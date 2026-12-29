#!/bin/sh
# Fetches rvoip at the tested version and builds the browser-to-phone gateway.
# Needs: git, Node 22+, and on a Mac: brew install rust opus
set -e
cd "$(dirname "$0")"
[ -d rvoip ] || git clone -q https://github.com/eisenzopf/rvoip rvoip
git -C rvoip checkout -q 50f1bab7b439aad61294204d2c6f31f9edbcc009
git -C rvoip checkout -q -- .
# Use the Opus library already installed instead of building one.
if [ ! -d opus-sys ]; then
  curl -sfL https://static.crates.io/crates/opus/opus-0.4.0.crate | tar xz
  mv opus-0.4.0 opus-sys
  awk '{print} /^version = "0\.7\.3"$/ {print "default-features = false"}' opus-sys/Cargo.toml > opus-sys/Cargo.tmp && mv opus-sys/Cargo.tmp opus-sys/Cargo.toml
fi
git -C rvoip apply ../rvoip.patch
cp call.html rvoip/examples/12-customer-escalation-sip-webrtc/static/customer.html
cd rvoip/examples
OPUS_LIB_DIR="${OPUS_LIB_DIR:-$(brew --prefix opus)/lib}" cargo build -p rvoip-example-customer-escalation-sip-webrtc
echo "Built. Now: cp .env.example .env, fill it in, and run: node start.mjs"
