## hw-03 — raw HTTP/HTTPS server

HTTP/1.1 server built on raw TCP sockets, without the `http` and `https` modules.
The request line and headers are parsed manually, the response is built as plain text.

### How to run

HTTP server (port 3000):

```
node src/server.js
```

HTTPS server (port 3443) needs a self-signed certificate first:

```
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -keyout certs/key.pem -out certs/cert.pem -days 365 -subj "/CN=localhost"
```

Then:

```
node src/https-server.js
```

## Routes

- `GET /` — 200 OK, text/plain
- `GET /headers` — request headers parsed into a map with lower-case keys
- anything else — 404 Not Found

## Debug session

```
openssl s_client -connect localhost:3443 -servername localhost
```

Output:

```
Connecting to ::1
depth=0 CN=localhost
verify error:num=18:self-signed certificate
verify return:1
depth=0 CN=localhost
verify return:1
CONNECTED(00000005)
---
Certificate chain
 0 s:CN=localhost
   i:CN=localhost
   a:PKEY: RSA, 2048 (bit); sigalg: sha256WithRSAEncryption
   v:NotBefore: Jul 31 08:54:44 2026 GMT; NotAfter: Jul 31 08:54:44 2027 GMT
---
Server certificate
-----BEGIN CERTIFICATE-----
...
-----END CERTIFICATE-----
subject=CN=localhost
issuer=CN=localhost
---
No client certificate CA names sent
Peer signing digest: SHA256
Peer signature type: rsa_pss_rsae_sha256
Negotiated TLS1.3 group: X25519MLKEM768
---
SSL handshake has read 2453 bytes and written 1620 bytes
Verification error: self-signed certificate
---
Verify return code: 18 (self-signed certificate)
```

Error code 18 means the certificate is self-signed (issuer is the same as subject), so it is not signed by any trusted CA — for a local self-signed certificate this error is expected.
