const net = require('net');

const PORT = 3000;

function parseRequest(text) {
  const headersEnd = text.indexOf('\r\n\r\n');
  if (headersEnd === -1) return null;

  const lines = text.slice(0, headersEnd).split('\r\n');
  const [method, path] = lines[0].split(' ');

  const headers = {};
  for (const line of lines.slice(1)) {
    const index = line.indexOf(':');
    const name = line.slice(0, index).trim().toLowerCase();
    const value = line.slice(index + 1).trim();
    headers[name] = value;
  }

  return { method, path, headers };
}

function buildResponse(status, statusText, body) {
  return (
    `HTTP/1.1 ${status} ${statusText}\r\n` +
    'Content-Type: text/plain\r\n' +
    `Content-Length: ${Buffer.byteLength(body)}\r\n` +
    'Connection: close\r\n' +
    '\r\n' +
    body
  );
}

function handleRequest(request) {
  if (request.method === 'GET' && request.path === '/') {
    return buildResponse(200, 'OK', 'Server is running');
  }

  if (request.method === 'GET' && request.path === '/headers') {
    let body = '';
    for (const name in request.headers) {
      body += `${name}: ${request.headers[name]}\n`;
    }
    return buildResponse(200, 'OK', body);
  }

  return buildResponse(404, 'Not Found', 'Not Found\n');
}

function handleConnection(socket) {
  let data = '';

  socket.on('data', (chunk) => {
    data += chunk;

    const request = parseRequest(data);
    if (request) {
      socket.end(handleRequest(request));
    }
  });

  socket.on('error', () => socket.destroy());
}

if (require.main === module) {
  net.createServer(handleConnection).listen(PORT, () => {
    console.log(`HTTP server started on http://localhost:${PORT}`);
  });
}

module.exports = { handleConnection };
