#!/bin/sh
# Calls a SIP address with baresip, plays question.wav (8 kHz mono) and writes what it hears to answer.wav.
# Usage: ./call.sh sip:agent@192.168.1.20:5070 question.wav
# baresip does not use 127.0.0.1: use this computer's network address, and start the agent with SIP_HOST set to it.
set -eu
target=$1; question=$2
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mods=${BARESIP_MODULES:-/opt/homebrew/opt/baresip/lib/baresip/modules}
cat > "$dir/config" <<CFG
module_path $mods
audio_source aufile,$question
audio_player aufile,$PWD/answer.wav
audio_alert aufile,$dir/alert.wav
module g711.so
module aufile.so
module auconv.so
module auresamp.so
module_app account.so
module_app menu.so
CFG
echo '<sip:bare@127.0.0.1>;regint=0;audio_codecs=PCMU/8000/1' > "$dir/accounts"
: > "$dir/contacts"
baresip -4 -f "$dir" -e "d $target" -t "${SECONDS_TO_RUN:-28}"
