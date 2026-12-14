#!/bin/sh
# Self-signed certificate for local HTTPS testing. For production use a real certificate (e.g. Let's Encrypt) via TLS_KEY / TLS_CERT.
mkdir -p "$(dirname "$0")/certs" && openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=localhost" -keyout "$(dirname "$0")/certs/key.pem" -out "$(dirname "$0")/certs/cert.pem" && echo "Certificate created in server/certs"
