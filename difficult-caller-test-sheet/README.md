# Difficult Caller Test Sheet

## Supported systems

The sheet opens in any spreadsheet. The scripted callers were run on macOS with Node.js 26.15.1.

## Prerequisites

For the scripted callers: `../sip-agent`, `say`, whisper.cpp and an agent with a SIP address.

## Commands

```sh
cp difficult-caller-test-sheet/sheet.csv my-test.csv

cd difficult-caller-test-sheet
SIP_USER=caller SIP_PASSWORD=none STUN_SERVER=stun.l.google.com:19302 PAUSE_MS=2500 \
WHISPER_MODEL=/path/to/ggml-base.en.bin \
node callers.mjs sip:YOUR-ADDRESS@sip.vapi.ai
```

## Expected result

A filled sheet with pass or fail and one fix for each of ten callers. `results-2026-12-30.csv` is the run against the First Browser Voice Agent: four pass (one after repair), five fail, one not run.

## Tests

```sh
cd difficult-caller-test-sheet && node test.mjs
```

Offline: both sheets have ten callers.

## Troubleshooting

- `"reason":"401"`: set `SIP_PASSWORD` to any value when the address has no password.
- Replies are cut off: raise `PAUSE_MS`.

## Recipes and projects

Project: https://voiceaiforthecurious.com/build/difficult-caller-test-sheet/  
Recipe: https://voiceaibuilder.dev/cookbook/ten-difficult-callers

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev
