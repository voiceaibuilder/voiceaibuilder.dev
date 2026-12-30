# A small FreeSWITCH bridge

A FreeSWITCH SIP edge on this computer only: SIP over UDP, WS and WSS, two local users and one agent route. Passwords are generated at each start.

## Supported systems

Node.js 22 or newer with FreeSWITCH installed. Tested on macOS. Linux is untested.

## Prerequisites

Node.js 22 or newer and FreeSWITCH installed.

## Commands

```sh
cd freeswitch-bridge
node bridge.mjs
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

Recipe: https://voiceaibuilder.dev/cookbook/freeswitch-bridge  
Project: https://voiceaibuilder.dev/projects/freeswitch-bridge

- Prerequisites: A FreeSWITCH installation, a browser or SIP client and a controlled endpoint.
- Expected result: The selected endpoints can call through the bridge and the builder can explain each segment.
- Next experiment: [Add an AI extension to FreePBX](https://voiceaibuilder.dev/cookbook/freepbx-ai-extension)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev
