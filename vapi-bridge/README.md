# Let a Vapi agent answer your FWD number

    cp .env.example .env   # your FWD values and VAPI_SIP
    node bridge.mjs

Then call your FWD number. Calls use Vapi credits. Stop with Ctrl-C.

## Setup

Node 22 or newer, the `sip-agent` folder beside this one, a FWD number and password, and your own Vapi assistant with a SIP address.

## Expected result

A call to your FWD number is answered by your Vapi assistant.

## Recipe

https://voiceaibuilder.dev/cookbook/fwd-to-vapi
https://voiceaibuilder.dev/cookbook/browser-fwd-vapi

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
