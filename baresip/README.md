# baresip agent endpoints

## Run

```sh
# start the agent with SIP_HOST set to this computer's network address
./call.sh sip:agent@192.168.1.20:5070 question.wav
```

## Mock mode

There is no mock mode: baresip places a real call.

## Replaceable connection points

- the address to call and the WAV file
- `BARESIP_MODULES`, `SECONDS_TO_RUN`

## Expected result

answer.wav holds what the other end said.

## Reset instructions

Ctrl-C. The temporary configuration is removed.

## Setup

baresip installed (on a Mac: `brew install baresip`), a WAV file (8 kHz mono) and a SIP agent to call.

## Recipe

https://voiceaibuilder.dev/kits
https://voiceaibuilder.dev/cookbook/inbound-sip-agent

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
