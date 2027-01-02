# Inspect and check a vCon

Read a conversation record before you pass it on: who was there, what happened and what software made of it.

## Supported systems

Node.js 22 or newer for the inspector. Python 3 and the `vcon` package for the validator. The inspector is tested on macOS. Linux is untested.

## Prerequisites

Node.js 22 or newer for the inspector. Python 3 and the `vcon` package for the validator.

## Commands

```sh
cd vcon
node inspect.mjs sample.json
node inspect.mjs sample-fwd-shape.json
# validator
python3 -m venv venv && . venv/bin/activate && pip install vcon
python3 validate.py your-call.vcon.json
```

To record a call and validate it, from the repository root:

```sh
cd sip-agent
export WHISPER_MODEL=/path/to/ggml-base.en.bin

# terminal 1
VCON_DIR=journal SIP_HOST=127.0.0.1 SIP_PORT=5070 node run.mjs answer

# terminal 2
SIP_HOST=127.0.0.1 SIP_USER=caller node run.mjs call sip:agent@127.0.0.1:5070

python3 -m venv venv && . venv/bin/activate && pip install vcon
python3 validate.py journal/*.vcon.json
```

## Configuration

`sample.json` is the made-up record from the site. Point the inspector at your own file.

## Expected result

The inspector lists two parties, the dialog and the analysis. The validator prints `valid` for a current record.

Both samples are made up. Your own call records can hold names, addresses and a recording link, so read a file before you share it.

## Tests

```sh
cd vcon && node test.mjs
```

Offline: the inspector reads the sample and reports its parties, dialog and analysis.

## Troubleshooting

- `not a vCon`: the file needs `vcon`, `parties` and `dialog`.
- `ModuleNotFoundError: vcon`: run `. venv/bin/activate`, then `pip install vcon`.
- A field is missing: versions differ. FWD call records say 0.0.1 and the starter agent writes 0.5.0.

## Recipes and projects

### Create a vCon call journal

Recipe ID: R-011  
Recipe: https://voiceaibuilder.dev/cookbook/vcon-call-journal  
Project: https://voiceaibuilder.dev/projects/vcon-call-journal

- Prerequisites: A completed test call, a vCon starter and a safe sample.
- Expected result: You have a portable conversation record that another approved step can understand.
- Next experiment: [Test the agent with people who do not follow the script](https://voiceaibuilder.dev/cookbook/ten-difficult-callers)

### Give a conversation a durable, structured memory

Recipe: https://voiceaibuilder.dev/cookbook/add-a-vcon

- Expected result: The record identifies the conversation, separates caller words from tool results and carries only the context the next step needs. The next handler can explain the source of its context. The record does not become a place to hide unsupported conclusions.

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P009, Lesson 9: [Create a vCon call journal](https://voiceaibuilder.dev/projects/vcon-call-journal)
- LP-P022, Lesson 22: [Reconnect after a dropped call](https://voiceaibuilder.dev/projects/reconnect-after-drop)
- LP-P027, Lesson 27: [Build a fictional receptionist](https://voiceaibuilder.dev/projects/receptionist)
- LP-P028, Lesson 28: [Connect receptionist to a calendar](https://voiceaibuilder.dev/projects/confirm-an-appointment)
- LP-P029, Lesson 29: [Make a reservation from a small list](https://voiceaibuilder.dev/projects/make-a-reservation)
- LP-P030, Lesson 30: [Check inventory without guessing](https://voiceaibuilder.dev/projects/check-inventory)
<!-- /lessons -->
