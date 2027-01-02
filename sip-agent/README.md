# An agent and a caller over SIP, with call flows

A SIP voice agent you can read: it listens, answers from a small rule brain and speaks. Replace `brain()`, `speak()` or `transcribe()` in `agent.mjs`.

## Supported systems

Node.js 22 or newer. Tested on macOS with `say` and whisper.cpp. Linux with `espeak-ng` is untested.

## Prerequisites

Node.js 22 or newer. For speech: `say` on a Mac or `espeak-ng`, and whisper.cpp (`whisper-cli`) with a model file.

## Commands

```sh
export WHISPER_MODEL=/path/to/ggml-base.en.bin
SIP_HOST=127.0.0.1 SIP_PORT=5070 node run.mjs answer
# in a second terminal
export WHISPER_MODEL=/path/to/ggml-base.en.bin
SIP_HOST=127.0.0.1 SIP_USER=caller node run.mjs call sip:agent@127.0.0.1:5070
# or type to the agent: no network, no audio, not a call
node run.mjs mock
```

### Two agents

On this computer:

```sh
cd sip-agent

# terminal 1: the receiving agent
export WHISPER_MODEL=/path/to/ggml-base.en.bin
FLOW=two-agent-receiver SIP_HOST=127.0.0.1 SIP_PORT=5070 node run.mjs answer

# terminal 2: the caller agent
export WHISPER_MODEL=/path/to/ggml-base.en.bin
ROLE=agent FLOW=two-agent-caller SIP_HOST=127.0.0.1 SIP_USER=caller node run.mjs call sip:agent@127.0.0.1:5070
```

Over two FWD numbers:

```sh
cd sip-agent

# terminal 1: the receiving agent registers on your second FWD number
export WHISPER_MODEL=/path/to/ggml-base.en.bin
export SIP_SERVER=host:port SIP_USER=second-login SIP_PASSWORD=second-password
export STUN_SERVER=stun.l.google.com:19302
FLOW=two-agent-receiver node run.mjs answer

# terminal 2: the caller agent registers and calls it
export WHISPER_MODEL=/path/to/ggml-base.en.bin
export SIP_SERVER=host:port SIP_USER=login SIP_PASSWORD=password
export STUN_SERVER=stun.l.google.com:19302
ROLE=agent FLOW=two-agent-caller node run.mjs call SECOND-NUMBER
```

## Configuration

`.env.example` lists every setting. `receptionist.example.json` is the receptionist's words: copy it to `receptionist.json` and edit it.

## Expected result

The caller hears that sample order A1041 is shipped and A1042 is processing.

`FLOW=intake`, `booking`, `reminder`, `transfer` or `receptionist` changes what the agent does. The two-agent roles are under Commands. Stop each process with Ctrl-C.

## Tests

```sh
cd sip-agent && node test.mjs
```

Offline: order answers, each call flow, one booking not made twice and the vCon shape. With `WHISPER_MODEL` set it also places one call from this computer to itself.

## Troubleshooting

- `unknown FLOW`: use intake, booking, reminder, transfer, receptionist, two-agent-caller or two-agent-receiver.
- Nothing is transcribed: check that `WHISPER_MODEL` points to a model file.
- `registration failed`: check `SIP_SERVER`, `SIP_USER` and `SIP_PASSWORD`, then stop any other client using that identity.
- The call connects and you hear nothing: set `STUN_SERVER` for an account call, or `SIP_HOST=127.0.0.1` for a local one.
- `EADDRINUSE`: another process holds the port. Choose a different `SIP_PORT`.

## Recipes and projects

### Put a Vapi agent on a SIP address and call it

Recipe ID: R-024  
Recipe: https://voiceaibuilder.dev/cookbook/vapi-sip-agent  
Project: https://voiceaibuilder.dev/projects/vapi-sip-agent

- Prerequisites: A Vapi account, an assistant and a SIP client.
- Expected result: The caller reaches the Vapi agent through SIP.
- Next experiment: [Let a Vapi agent answer your FWD number](https://voiceaibuilder.dev/cookbook/fwd-to-vapi)

### Build an inbound SIP agent

Recipe ID: R-006  
Recipe: https://voiceaibuilder.dev/cookbook/inbound-sip-agent  
Project: https://voiceaibuilder.dev/projects/inbound-sip-agent

- Prerequisites: An agent, a SIP address and a caller endpoint.
- Expected result: The agent answers an inbound SIP call and handles one defined request.
- Next experiment: [Build an outbound SIP agent](https://voiceaibuilder.dev/cookbook/outbound-sip-agent)

### Build an outbound SIP agent

Recipe ID: R-007  
Recipe: https://voiceaibuilder.dev/cookbook/outbound-sip-agent  
Project: https://voiceaibuilder.dev/projects/outbound-sip-agent

- Prerequisites: An agent, a permitted destination endpoint and an outbound route.
- Expected result: The agent starts a controlled call, states its purpose and ends cleanly.
- Next experiment: [Let two voice agents call each other through SIP](https://voiceaibuilder.dev/cookbook/agent-to-agent-sip)

### Let two voice agents call each other through SIP

Recipe ID: R-008  
Recipe: https://voiceaibuilder.dev/cookbook/agent-to-agent-sip  
Project: https://voiceaibuilder.dev/projects/agent-to-agent-sip

- Prerequisites: Use two agent configurations, two SIP addresses or test endpoints, a caller path and a strict conversation goal. Start on FWD or another controlled Internet voice path before adding public telephone numbers. Give each agent a name and one responsibility.
- Expected result: The caller agent asks "What is your sample order number?" The receiving agent asks it back once. The caller agent answers 12345. The receiving agent says "Thanks. I have recorded sample order number 12345. This test is complete." The caller agent says "Thanks. The test is complete." and the call ends. Neither agent repeats a line.
- Next experiment: [Move a caller from an agent to a person without making them start over](https://voiceaibuilder.dev/cookbook/sip-handoff)

### Move a caller from an agent to a person without making them start over

Recipe ID: R-009  
Recipe: https://voiceaibuilder.dev/cookbook/sip-handoff  
Project: https://voiceaibuilder.dev/projects/sip-handoff

- Prerequisites: Use two SIP endpoints or a controlled FWD path, one agent, a reason for calling and a short context record. The destination may be another agent, an open-source SIP client or a human endpoint. Keep the first transfer inside the test environment.
- Expected result: The caller hears a clear handoff message, the destination receives the call and the next handler receives the approved context. When transfer fails, the agent offers a message, retry or another destination instead of leaving silence.
- Next experiment: [Bridge a browser to SIP](https://voiceaibuilder.dev/cookbook/bridge-a-browser-to-sip)

### Build a transfer and escalation flow

Recipe ID: R-022  
Recipe: https://voiceaibuilder.dev/cookbook/transfer-escalation  
Project: https://voiceaibuilder.dev/projects/transfer-escalation

- Prerequisites: An agent, a human endpoint and a clear escalation rule.
- Expected result: The caller reaches a person with context and a clear fallback if nobody answers.
- Next experiment: [Call an Internet voice endpoint from your browser](https://voiceaibuilder.dev/cookbook/browser-fwd-rvoip)

### Build a voice intake flow

Recipe ID: R-019  
Recipe: https://voiceaibuilder.dev/cookbook/voice-intake  
Project: https://voiceaibuilder.dev/projects/voice-intake

- Prerequisites: An agent, one intake goal and a safe record.
- Expected result: The agent gathers a small amount of useful information and gives the caller a clear next action.
- Next experiment: [Build a booking agent](https://voiceaibuilder.dev/cookbook/booking-agent)

### Build a booking agent

Recipe ID: R-020  
Recipe: https://voiceaibuilder.dev/cookbook/booking-agent  
Project: https://voiceaibuilder.dev/projects/booking-agent

- Prerequisites: An agent, a test calendar and a booking rule.
- Expected result: The caller receives a clear choice and a confirmed result or a human handoff.
- Next experiment: [Build a reminder or survey agent](https://voiceaibuilder.dev/cookbook/reminder-survey-agent)

### Build a reminder or survey agent

Recipe ID: R-021  
Recipe: https://voiceaibuilder.dev/cookbook/reminder-survey-agent  
Project: https://voiceaibuilder.dev/projects/reminder-survey-agent

- Prerequisites: An agent, a test caller and one short question set.
- Expected result: The agent completes a small reminder or survey and ends cleanly.
- Next experiment: [Build a transfer and escalation flow](https://voiceaibuilder.dev/cookbook/transfer-escalation)

### Find the latency in the call

Recipe ID: R-013  
Recipe: https://voiceaibuilder.dev/cookbook/latency-detective  
Project: https://voiceaibuilder.dev/projects/latency-detective

- Prerequisites: A call trace or timing worksheet and one repeatable call.
- Expected result: You can describe where the response delay comes from instead of calling every delay latency.
- Next experiment: [Survive interruption and barge-in](https://voiceaibuilder.dev/cookbook/interruption-and-barge-in)

### Survive interruption and barge-in

Recipe ID: R-014  
Recipe: https://voiceaibuilder.dev/cookbook/interruption-and-barge-in  
Project: https://voiceaibuilder.dev/projects/interruption-and-barge-in

- Prerequisites: An agent with interruption handling and a short test script.
- Expected result: The agent handles an interruption without forcing the caller to start over.
- Next experiment: [Reconnect after a dropped call](https://voiceaibuilder.dev/cookbook/reconnect-after-drop)

### Reconnect after a dropped call

Recipe ID: R-015  
Recipe: https://voiceaibuilder.dev/cookbook/reconnect-after-drop  
Project: https://voiceaibuilder.dev/projects/reconnect-after-drop

- Prerequisites: A controlled endpoint, a reconnect rule and a small call record.
- Expected result: The builder can explain what happens after a dropped call and how the system recovers.
- Next experiment: [Build a FreeSWITCH voice bridge](https://voiceaibuilder.dev/cookbook/freeswitch-bridge)

### Test the agent with people who do not follow the script

Recipe ID: R-012  
Recipe: https://voiceaibuilder.dev/cookbook/ten-difficult-callers  
Project: https://voiceaibuilder.dev/projects/ten-difficult-callers

- Prerequisites: An agent, ten caller situations and a simple scorecard.
- Expected result: The agent does not need to satisfy every caller request. It should recognize the situation, explain what it can do, ask a useful follow-up, hand off or end cleanly. It should never invent a tool result or trap the caller in a loop.
- Next experiment: [Find the latency in the call](https://voiceaibuilder.dev/cookbook/latency-detective)

### Browser to SIP

Recipe ID: R-004  
Recipe: https://voiceaibuilder.dev/cookbook/browser-to-sip  
Project: https://voiceaibuilder.dev/projects/browser-to-sip

- Prerequisites: A browser, a microphone, a SIP endpoint and a browser-to-SIP bridge.
- Expected result: A browser caller reaches a SIP endpoint and the call has a clear path from microphone to speaker.
- Next experiment: [Let two agents talk](https://voiceaibuilder.dev/cookbook/let-two-agents-talk)

### Create a vCon call journal

Recipe ID: R-011  
Recipe: https://voiceaibuilder.dev/cookbook/vcon-call-journal  
Project: https://voiceaibuilder.dev/projects/vcon-call-journal

- Prerequisites: A completed test call, a vCon starter and a safe sample.
- Expected result: You have a portable conversation record that another approved step can understand.
- Next experiment: [Test the agent with people who do not follow the script](https://voiceaibuilder.dev/cookbook/ten-difficult-callers)

### Build an agent that answers, routes and remembers one detail

Recipe: https://voiceaibuilder.dev/cookbook/receptionist  
Project: https://voiceaibuilder.dev/projects/receptionist

- Prerequisites: Choose a voice agent platform or framework, a caller endpoint, a short greeting, three caller intents and one fallback. Start with a browser or SIP endpoint. You do not need a public telephone number for this recipe.
- Expected result: The agent greets the caller, understands one of the defined requests, gives the approved answer, routes or takes a message and explains its fallback. The agent does not invent an answer, repeat a question forever or pretend that a failed tool succeeded.
- Next experiment: [Give the agent one safe way to do useful work](https://voiceaibuilder.dev/cookbook/connect-a-tool)

### Bridge a browser to SIP

Recipe ID: R-010  
Recipe: https://voiceaibuilder.dev/cookbook/bridge-a-browser-to-sip  
Project: https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip

- Prerequisites: A browser, a secure bridge, a SIP endpoint and microphone access.
- Expected result: The browser and SIP endpoint can exchange audio through the bridge.
- Next experiment: [Create a vCon call journal](https://voiceaibuilder.dev/cookbook/vcon-call-journal)

### Build a FreeSWITCH voice bridge

Recipe ID: R-016  
Recipe: https://voiceaibuilder.dev/cookbook/freeswitch-bridge  
Project: https://voiceaibuilder.dev/projects/freeswitch-bridge

- Prerequisites: A FreeSWITCH installation, a browser or SIP client and a controlled endpoint.
- Expected result: The selected endpoints can call through the bridge and the builder can explain each segment.
- Next experiment: [Add an AI extension to FreePBX](https://voiceaibuilder.dev/cookbook/freepbx-ai-extension)

### Give a conversation a durable, structured memory

Recipe: https://voiceaibuilder.dev/cookbook/add-a-vcon

- Expected result: The record identifies the conversation, separates caller words from tool results and carries only the context the next step needs. The next handler can explain the source of its context. The record does not become a place to hide unsupported conclusions.

### Let two agents talk

Recipe ID: R-005  
Recipe: https://voiceaibuilder.dev/cookbook/let-two-agents-talk

- Expected result: The caller agent asks "What is your sample order number?" The receiving agent asks it back once. The caller agent answers 12345. The receiving agent says "Thanks. I have recorded sample order number 12345. This test is complete." The caller agent says "Thanks. The test is complete." and the call ends. Neither agent repeats a line.

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P003, Lesson 3: [Call an Internet endpoint from your browser](https://voiceaibuilder.dev/projects/browser-fwd-rvoip)
- LP-P004, Lesson 4: [Point a browser at SIP](https://voiceaibuilder.dev/projects/browser-to-sip)
- LP-P005, Lesson 5: [Bridge a browser to SIP](https://voiceaibuilder.dev/projects/bridge-a-browser-to-sip)
- LP-P007, Lesson 7: [Let Vapi answer an FWD identity](https://voiceaibuilder.dev/projects/fwd-to-vapi)
- LP-P008, Lesson 8: [Call a Vapi agent from a browser over FWD](https://voiceaibuilder.dev/projects/browser-fwd-vapi)
- LP-P009, Lesson 9: [Create a vCon call journal](https://voiceaibuilder.dev/projects/vcon-call-journal)
- LP-P010, Lesson 10: [Build an inbound SIP agent](https://voiceaibuilder.dev/projects/inbound-sip-agent)
- LP-P011, Lesson 11: [Build an outbound SIP agent](https://voiceaibuilder.dev/projects/outbound-sip-agent)
- LP-P012, Lesson 12: [Let two voice agents call each other](https://voiceaibuilder.dev/projects/agent-to-agent-sip)
- LP-P013, Lesson 13: [Build a FreeSWITCH voice bridge](https://voiceaibuilder.dev/projects/freeswitch-bridge)
- LP-P014, Lesson 14: [Move a caller to a person](https://voiceaibuilder.dev/projects/sip-handoff)
- LP-P015, Lesson 15: [Build transfer and escalation behavior](https://voiceaibuilder.dev/projects/transfer-escalation)
- LP-P016, Lesson 16: [Build a voice intake flow](https://voiceaibuilder.dev/projects/voice-intake)
- LP-P017, Lesson 17: [Build a booking agent](https://voiceaibuilder.dev/projects/booking-agent)
- LP-P018, Lesson 18: [Build a reminder or survey agent](https://voiceaibuilder.dev/projects/reminder-survey-agent)
- LP-P019, Lesson 19: [Test ten difficult callers](https://voiceaibuilder.dev/projects/ten-difficult-callers)
- LP-P020, Lesson 20: [Find latency in the call](https://voiceaibuilder.dev/projects/latency-detective)
- LP-P021, Lesson 21: [Survive interruption and barge-in](https://voiceaibuilder.dev/projects/interruption-and-barge-in)
- LP-P025, Lesson 25: [Add an AI extension to FreePBX](https://voiceaibuilder.dev/projects/freepbx-ai-extension)
- LP-P032, Lesson 32: [Give the agent one safe tool](https://voiceaibuilder.dev/projects/connect-a-tool)
<!-- /lessons -->
