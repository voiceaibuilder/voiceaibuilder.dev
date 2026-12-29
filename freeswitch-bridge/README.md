# FreeSWITCH bridges

## Run

```sh
node bridge.mjs
```

## Mock mode

There is no mock mode: it starts a real FreeSWITCH on this computer.

## Replaceable connection points

- users 1000 and 1001, and the `agent` route (point it at ../sip-agent/relay.mjs to reach an account)
- `BIND`, `AGENT_ADDR`, `BRIDGE_PASSWORD`

## Expected result

SIP on 127.0.0.1:5090, WS on 5066, WSS on 7443. A wrong password is refused.

## Reset instructions

Ctrl-C. Configuration, certificate and logs are removed.

## Setup

Node 22 or newer and FreeSWITCH installed.

## Recipe

https://voiceaibuilder.dev/cookbook/freeswitch-bridge

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
