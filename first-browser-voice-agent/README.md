# First Browser Voice Agent

## Supported systems

A desktop or laptop browser. The scripted call was run on macOS with Node.js 26.15.1.

## Prerequisites

A Vapi account. For the scripted call: `../sip-agent`, `say`, whisper.cpp and a Vapi SIP address assigned to the assistant.

## Commands

Create an assistant in Vapi. Paste `greeting.txt` as the first message and `instructions.txt` as the system prompt. Publish, then select Talk and ask the questions in `questions.txt`.

The scripted call over SIP:

```sh
SIP_USER=caller SIP_PASSWORD=none STUN_SERVER=stun.l.google.com:19302 PAUSE_MS=2500 \
WHISPER_MODEL=/path/to/ggml-base.en.bin \
QUESTIONS="$(paste -sd'|' first-browser-voice-agent/questions.txt)" \
node sip-agent/run.mjs call sip:YOUR-ADDRESS@sip.vapi.ai
```

## Expected result

The agent greets you, answers from the guide and says it does not have information it was not given.

## Tests

```sh
cd first-browser-voice-agent && node test.mjs
```

Offline: the files are present. The real check is the call.

Over SIP on December 30, 2026 the two source questions and the unknown question were answered as expected. "Explain in a different way" returned the same sentence. The greeting does not say the agent is automated. The browser call has not passed: Vapi received no microphone audio.

## Troubleshooting

- `"reason":"401"`: set `SIP_PASSWORD` to any value when the address has no password.
- "Assistant Did Not Receive Customer Audio": check the browser and system microphone permission.
- The caller talks over the agent's answer: raise `PAUSE_MS`.

## Recipes and projects

Project: https://voiceaiforthecurious.com/build/first-browser-voice-agent/  
Recipe: https://voiceaibuilder.dev/cookbook/your-first-voice-agent

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev
