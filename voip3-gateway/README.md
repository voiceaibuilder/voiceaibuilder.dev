# Call from your browser through rvoip

Chrome talks to an rvoip gateway, a relay places the call on FWD, and whoever answers hears you. rvoip is the open-source VoIP 3 library: https://github.com/eisenzopf/rvoip.

## Supported systems

macOS with git, Node.js 22 or newer, and `brew install rust opus`. Other systems are untested.

## Prerequisites

git, Node.js 22 or newer, `brew install rust opus`, one FWD identity and a destination to call: a second endpoint of your own or the FWD test line 67144. The `sip-agent` folder beside this one.

## Commands

```sh
cd voip3-gateway
./setup.sh
cp .env.example .env   # your FWD values and RELAY_TO
node start.mjs
# then open http://127.0.0.1:8770 in Chrome and press Call
```

## Configuration

`.env.example` lists the FWD settings and `RELAY_TO`, the one place browser calls go.

## Expected result

The page connects, the endpoint you call answers and each side hears the other.

Stop with Ctrl-C.

## Tests

```sh
cd voip3-gateway && node test.mjs
```

Offline: the files are present, the scripts parse and a missing setting is reported by name.

## Troubleshooting

- `run ./setup.sh first`: the gateway has not been built.
- `set RELAY_TO in voip3-gateway/.env`: fill in the setting named.
- The page connects and the other side never rings: check the FWD values and that only one client is using that identity.
- No audio from the browser: allow the microphone and use http://127.0.0.1, not another address.
- The page has no keypad.

## Recipes and projects

### Call an Internet voice endpoint from your browser

Recipe ID: R-023  
Recipe: https://voiceaibuilder.dev/cookbook/browser-fwd-rvoip  
Project: https://voiceaibuilder.dev/projects/browser-fwd-rvoip

- Prerequisites: A terminal, Chrome, one FWD account and a destination: a second endpoint of your own or the FWD test line 67144.
- Expected result: The browser should place the call to the selected FWD identity. When the second endpoint answers, you should hear audio in both directions. The browser should show a connection state and the call should stop when you end it or close the page. The result proves a browser, bridge, SIP path and FWD endpoint can work together. It does not prove that every browser, network, codec or agent path will behave the same way.
- Next experiment: [Put a Vapi agent on a SIP address and call it](https://voiceaibuilder.dev/cookbook/vapi-sip-agent)

### Browser to SIP

Recipe ID: R-004  
Recipe: https://voiceaibuilder.dev/cookbook/browser-to-sip  
Project: https://voiceaibuilder.dev/projects/browser-to-sip

- Prerequisites: A browser, a microphone, a SIP endpoint and a browser-to-SIP bridge.
- Expected result: A browser caller reaches a SIP endpoint and the call has a clear path from microphone to speaker.
- Next experiment: [Let two agents talk](https://voiceaibuilder.dev/cookbook/let-two-agents-talk)

### Bridge a browser to SIP

Recipe ID: R-010  
Recipe: https://voiceaibuilder.dev/cookbook/bridge-a-browser-to-sip  
Project: https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip

- Prerequisites: A browser, a secure bridge, a SIP endpoint and microphone access.
- Expected result: The browser and SIP endpoint can exchange audio through the bridge.
- Next experiment: [Create a vCon call journal](https://voiceaibuilder.dev/cookbook/vcon-call-journal)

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

- LP-P003, Lesson 3: [Call an Internet endpoint from your browser](https://voiceaibuilder.dev/projects/browser-fwd-rvoip)
- LP-P004, Lesson 4: [Point a browser at SIP](https://voiceaibuilder.dev/projects/browser-to-sip)
- LP-P008, Lesson 8: [Call a Vapi agent from a browser over FWD](https://voiceaibuilder.dev/projects/browser-fwd-vapi)
<!-- /lessons -->
