export function readJsonBody(req) {
  // Vercel Node.js functions pre-parse JSON bodies into req.body; the raw
  // stream is then already consumed and would yield an empty body.
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    if (Buffer.isBuffer(req.body)) {
      return parseJsonText(req.body.toString('utf8'));
    }
    if (typeof req.body === 'string') {
      return parseJsonText(req.body);
    }
    if (typeof req.body === 'object') {
      return Promise.resolve(req.body);
    }
  }

  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      parseJsonText(data).then(resolve, reject);
    });
    req.on('error', reject);
  });
}

function parseJsonText(text) {
  if (!text) return Promise.resolve({});
  try {
    return Promise.resolve(JSON.parse(text));
  } catch {
    return Promise.reject(new Error('Invalid JSON'));
  }
}

export function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}