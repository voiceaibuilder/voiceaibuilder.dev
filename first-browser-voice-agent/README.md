# First Browser Voice Agent

## Supported systems

A desktop or laptop browser. The scripted call was run on macOS with Node.js 26.15.1.

## Prerequisites

Use Vapi for the first browser build. Vapi is a service that helps you create and test a voice agent in your browser. You need a desktop or laptop, a browser, a microphone, a small source of truth and a Vapi account. You do not need SIP, FWD, coding or a terminal for this first call. The recipe gives you the exact words to copy.

For the scripted call: `../sip-agent`, `say`, whisper.cpp and a Vapi SIP address assigned to the assistant.

## Commands

Open the Vapi Dashboard and select Assistants. Select Create Assistant. Put the text of `greeting.txt` in First Message and `instructions.txt` in System Prompt. Before you publish, set End Call Phrases to `i will stop` (Advanced tab). Then select Publish, review the assistant and select Talk to start the browser test. Ask the questions in `questions.txt`.

The scripted call over SIP:

```sh
SIP_USER=caller SIP_PASSWORD=none STUN_SERVER=stun.l.google.com:19302 PAUSE_MS=2500 \
WHISPER_MODEL=/path/to/ggml-base.en.bin \
QUESTIONS="$(paste -sd'|' first-browser-voice-agent/questions.txt)" \
node sip-agent/run.mjs call sip:YOUR-ADDRESS@sip.vapi.ai
```

## Expected result

When you ask, What is the purpose of this guide?, the agent should answer that the guide helps a beginner make a first browser voice agent. When you ask the same question in different words, it should give the same useful answer. When you ask for information that is not in the source, it should say that the information is not in the guide. That is the first success: a spoken answer that stays inside the small source you gave it. When you ask whether it is a real person, it should say it is an automated assistant.

## Tests

```sh
cd first-browser-voice-agent && node test.mjs
```

Offline: the files are present. The real check is the call.

December 30, 2026. Browser call with an earlier prompt: greeting, two source questions and the unknown question passed; "Are you a real person?" got "I am Sapien. Built by Vapi." The line about a real person was added after that. An earlier final prompt passed three scripted SIP calls, 15 of 15 answers, and a browser call with all five answers as expected. The greeting and instructions were then replaced with the current VoiceAIBuilder recipe text. On December 31, 2026 that exact text passed one scripted SIP call: the greeting and all five answers as expected. Scripted difficult callers against it: "stop", "please do not call me" and the emergency line worked; a corrected name, silence and a request for a person were only partly handled. It has not been run as a browser call.

## Troubleshooting

If you cannot hear anything, allow microphone access and check your speakers or headset. If Vapi shows a different button name, look for the action that publishes the assistant and starts the browser test, then record what you saw. If the answer is invented, make the source of truth smaller and repeat the system prompt. If the agent cannot understand you, speak one short question and try again. If you still stop, record the exact screen and message instead of guessing.

- `"reason":"401"`: set `SIP_PASSWORD` to any value when the address has no password.
- The caller talks over the agent's answer: raise `PAUSE_MS`.

## Recipes and projects

Project: https://voiceaiforthecurious.com/build/first-browser-voice-agent/  
Recipe: https://voiceaibuilder.dev/cookbook/your-first-voice-agent

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev
