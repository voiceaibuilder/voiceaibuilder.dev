# A small FreeSWITCH bridge

A FreeSWITCH SIP edge on this computer only: SIP over UDP, WS and WSS, two local users and one agent route. Passwords are generated at each start.

## Supported systems

Node.js 22 or newer with FreeSWITCH installed. Tested on macOS. Linux is untested.

## Prerequisites

Node.js 22 or newer and FreeSWITCH installed.

For the test call: the `sip-agent` folder beside this one, `say` on a Mac or `espeak-ng`, and whisper.cpp (`whisper-cli`) with a model file.

## Commands

```sh
# terminal 1: FreeSWITCH (brew install freeswitch)
export BRIDGE_PASSWORD=choose-a-password
cd freeswitch-bridge && node bridge.mjs

# terminal 2: endpoint 1000 registers and answers
export BRIDGE_PASSWORD=choose-a-password
cd sip-agent && export WHISPER_MODEL=/path/to/ggml-base.en.bin
SIP_SERVER=127.0.0.1:5090 SIP_USER=1000 SIP_PASSWORD=$BRIDGE_PASSWORD node run.mjs answer

# terminal 3: endpoint 1001 registers and calls it
export BRIDGE_PASSWORD=choose-a-password
cd sip-agent && export WHISPER_MODEL=/path/to/ggml-base.en.bin
SIP_SERVER=127.0.0.1:5090 SIP_USER=1001 SIP_PASSWORD=$BRIDGE_PASSWORD node run.mjs call sip:1000@127.0.0.1:5090
```

## Configuration

`.env.example` lists `BIND`, `AGENT_ADDR` and `BRIDGE_PASSWORD`.

## Expected result

SIP on 127.0.0.1:5090, WS on 5066 and WSS on 7443. A wrong password is refused.

Ctrl-C removes the configuration, certificate and logs.

## Tests

```sh
cd freeswitch-bridge && node test.mjs
```

Offline: the script parses. Starting it is the real check, and it needs FreeSWITCH.

## Troubleshooting

- `freeswitch: command not found`: install FreeSWITCH first.
- A port is in use: stop the other service on 5090, 5066 or 7443.
- A wrong password is refused: copy the one printed at start.

## Recipes and projects

### Build a FreeSWITCH voice bridge

Recipe ID: R-016  
Recipe: https://voiceaibuilder.dev/cookbook/freeswitch-bridge  
Project: https://voiceaibuilder.dev/projects/freeswitch-bridge

- Prerequisites: A FreeSWITCH installation, a browser or SIP client and a controlled endpoint.
- Expected result: The selected endpoints can call through the bridge and the builder can explain each segment.
- Next experiment: [Add an AI extension to FreePBX](https://voiceaibuilder.dev/cookbook/freepbx-ai-extension)

### Bridge a browser to SIP

Recipe ID: R-010  
Recipe: https://voiceaibuilder.dev/cookbook/bridge-a-browser-to-sip  
Project: https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip

- Prerequisites: A browser, a secure bridge, a SIP endpoint and microphone access.
- Expected result: The browser and SIP endpoint can exchange audio through the bridge.
- Next experiment: [Put a Vapi agent on a SIP address and call it](https://voiceaibuilder.dev/cookbook/vapi-sip-agent)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P005, Lesson 5: [Bridge a browser to SIP](https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip)
- LP-P013, Lesson 13: [Build a FreeSWITCH voice bridge](https://voiceaibuilder.dev/projects/freeswitch-bridge)
<!-- /lessons -->
