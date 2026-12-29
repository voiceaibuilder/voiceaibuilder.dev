# agent endpoints over SIP

## Run

```sh
export WHISPER_MODEL=/path/to/ggml-base.en.bin
SIP_HOST=127.0.0.1 SIP_PORT=5070 node run.mjs answer
SIP_HOST=127.0.0.1 SIP_USER=caller node run.mjs call sip:agent@127.0.0.1:5070
```

## Call flows

`FLOW=intake`, `booking`, `reminder`, `transfer` or `receptionist`. The receptionist reads `receptionist.json` from `FLOW_DIR`, the file a template on the site exports.

## Mock mode

`node run.mjs mock` — no network and no audio. A mock run is not a call.

## Replaceable connection points

- `brain()` in agent.mjs
- `speak()` and `transcribe()` in agent.mjs
- SIP account: .env.example

## Expected result

A1041 is shipped and A1042 is processing.

## Reset instructions

Stop each process with Ctrl-C.

## Setup

Node 22 or newer. Speech uses `say` on a Mac or `espeak-ng` elsewhere, and whisper.cpp (`whisper-cli`) with a model file. Unzip or clone so that `sip-agent/` sits beside any bridge kit that uses it.

## Recipe

https://voiceaibuilder.dev/cookbook/your-first-voice-agent
https://voiceaibuilder.dev/cookbook/inbound-sip-agent

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
