# browser WebRTC path

## Run

```sh
cd ../freeswitch-bridge && node bridge.mjs   # prints the password; type it on the page
# to reach an account: in another terminal, set RELAY_TO and your SIP_ values from Settings after login
cd ../sip-agent && node relay.mjs            # the page then calls "agent"
cd ../browser-webrtc && npm install
export WHISPER_MODEL=/path/to/ggml-base.en.bin
npm start                                        # open http://127.0.0.1:8765
```

## Mock mode

There is no mock mode: the page places a real call through the bridge.

## Replaceable connection points

- the `aiLayer()` function in app.src.js
- `brain()` in ../sip-agent/agent.mjs
- the WSS address and the number to call on the page
- the wss certificate is made by the bridge and is self-signed: open https://127.0.0.1:7443 once and accept it
- `.env`: ../sip-agent/.env.example

## Expected result

Grant microphone access, call a controlled SIP endpoint, add or inspect an AI layer and save a vCon. Keep the tab open.

## Reset instructions

Close the tab and stop both processes with Ctrl-C.

<!-- lessons -->
## Lessons that use this folder

- LP-P005, Lesson 5: [Bridge a browser to SIP](https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip)
- LP-P013, Lesson 13: [Build a FreeSWITCH voice bridge](https://voiceaibuilder.dev/projects/freeswitch-bridge)
<!-- /lessons -->
