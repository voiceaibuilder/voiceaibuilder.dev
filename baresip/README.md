# Call a SIP agent with baresip

Calls a SIP address with baresip, plays `question.wav` and writes what it hears to `answer.wav`.

## Supported systems

baresip on macOS. Other systems need `BARESIP_MODULES` set and are untested.

## Prerequisites

baresip (`brew install baresip`), an 8 kHz mono WAV file and a SIP agent to call.

## Commands

```sh
# start the agent with SIP_HOST set to this computer's network address
./call.sh sip:agent@192.168.1.20:5070 question.wav
```

## Configuration

`.env.example` lists `BARESIP_MODULES` and `SECONDS_TO_RUN`.

## Expected result

`answer.wav` holds what the other end said.

Ctrl-C removes the temporary configuration.

## Tests

```sh
cd baresip && node test.mjs
```

Offline: the script parses and baresip is found. Placing the call is the real check.

## Troubleshooting

- `Network is unreachable` with 127.0.0.1: use this computer's network address and start the agent with `SIP_HOST` set to it.
- `answer.wav` is empty: the question file must be 8 kHz mono.
- Modules not found: set `BARESIP_MODULES`.

## Recipes and projects

### Build an inbound SIP agent

Recipe ID: R-006  
Recipe: https://voiceaibuilder.dev/cookbook/inbound-sip-agent  
Project: https://voiceaibuilder.dev/projects/inbound-sip-agent

- Prerequisites: An agent, a SIP address and a caller endpoint.
- Expected result: The agent answers an inbound SIP call and handles one defined request.
- Next experiment: [Build an outbound SIP agent](https://voiceaibuilder.dev/cookbook/outbound-sip-agent)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P010, Lesson 10: [Build an inbound SIP agent](https://voiceaibuilder.dev/projects/inbound-sip-agent)
<!-- /lessons -->
