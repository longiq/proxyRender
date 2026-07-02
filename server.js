const express = require('express');
const { Readable } = require('stream');

const app = express();

const ANTHROPIC_API_URL = 'https://api.anthropic.com';

// Health check — does not touch the Anthropic API, safe to call anytime.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Buffer the raw request body so we can forward it byte-for-byte,
// regardless of content-type (JSON, SSE, etc.).
app.use('/v1', express.raw({ type: '*/*', limit: '50mb' }));

app.all('/v1/*', async (req, res) => {
  const targetUrl = `${ANTHROPIC_API_URL}${req.originalUrl}`;

  // Forward all incoming headers except hop-by-hop ones that must not
  // be copied between client/proxy/upstream connections.
  const headers = { ...req.headers };
  delete headers.host;
  delete headers.connection;
  delete headers['content-length'];

  try {
    const upstreamResponse = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : req.body,
      duplex: 'half',
    });

    res.status(upstreamResponse.status);
    for (const [key, value] of upstreamResponse.headers) {
      if (key.toLowerCase() === 'content-encoding') continue;
      if (key.toLowerCase() === 'transfer-encoding') continue;
      res.setHeader(key, value);
    }

    if (upstreamResponse.body) {
      // Stream the response straight through so SSE chunks (used by
      // Claude Code for tool_use/thinking events) reach the client
      // as they arrive, without buffering the whole response.
      Readable.fromWeb(upstreamResponse.body).pipe(res);
    } else {
      res.end();
    }
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(502).json({ error: 'Bad gateway', message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Anthropic reverse proxy listening on port ${PORT}`);
});
