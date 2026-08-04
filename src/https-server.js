const tls = require('tls');
const fs = require('fs');
const path = require('path');

const { handleConnection } = require('./server');

const PORT = 3443;

const options = {
  key: fs.readFileSync(path.join(__dirname, '../certs/key.pem')),
  cert: fs.readFileSync(path.join(__dirname, '../certs/cert.pem')),
};

tls.createServer(options, handleConnection).listen(PORT, () => {
  console.log(`HTTPS server started on https://localhost:${PORT}`);
});
