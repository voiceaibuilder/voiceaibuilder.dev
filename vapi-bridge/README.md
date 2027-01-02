# Let a Vapi agent answer your FWD number

Answers your FWD number and passes the call to your Vapi agent's SIP address, audio both ways.

## Supported systems

Node.js 22 or newer with the `sip-agent` folder beside this one. Tested on macOS. Linux is untested.

## Prerequisites

Node.js 22 or newer, the `sip-agent` folder beside this one, a FWD identity and your own Vapi assistant with a SIP address.

## Commands

```sh
cd vapi-bridge
cp .env.example .env   # your FWD values and VAPI_SIP
node bridge.mjs
# then call your FWD number
```

## Configuration

`.env.example` lists the FWD settings and `VAPI_SIP`.

## Expected result

A call to your FWD number is answered by your Vapi assistant.

Calls use Vapi credits. Stop with Ctrl-C.

## Tests

```sh
cd vapi-bridge && node test.mjs
```

Offline: the script parses and names the first missing setting. It does not call Vapi.

## Troubleshooting

- `set ... in vapi-bridge/.env`: fill in the setting named.
- `FWD sign-in failed`: check the FWD values and stop other clients using that identity.
- `Vapi: ...`: check `VAPI_SIP` and that the assistant has that SIP address.

## Recipes and projects

### Let a Vapi agent answer your FWD number

Recipe ID: R-025  
Recipe: https://voiceaibuilder.dev/cookbook/fwd-to-vapi  
Project: https://voiceaibuilder.dev/projects/fwd-to-vapi

- Prerequisites: A Vapi assistant, an FWD endpoint and a relay.
- Expected result: An FWD caller reaches the Vapi agent and hears the response.
- Next experiment: [Call your Vapi agent from a browser over FWD](https://voiceaibuilder.dev/cookbook/browser-fwd-vapi)

### Call your Vapi agent from a browser over FWD

Recipe ID: R-026  
Recipe: https://voiceaibuilder.dev/cookbook/browser-fwd-vapi  
Project: https://voiceaibuilder.dev/projects/browser-fwd-vapi

- Prerequisites: Chrome, a browser gateway, a Vapi agent and an FWD endpoint.
- Expected result: The browser reaches the Vapi agent over FWD and the caller can hear the response.
- Next experiment: [Create a vCon call journal](https://voiceaibuilder.dev/cookbook/vcon-call-journal)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P007, Lesson 7: [Let Vapi answer an FWD identity](https://voiceaibuilder.dev/projects/fwd-to-vapi)
- LP-P008, Lesson 8: [Call a Vapi agent from a browser over FWD](https://voiceaibuilder.dev/projects/browser-fwd-vapi)
<!-- /lessons -->
