# Inspect and check a vCon

Read a conversation record before you pass it on: who was there, what happened and what software made of it.

## Supported systems

Node.js 22 or newer for the inspector. Python 3 and the `vcon` package for the validator. The inspector was tested on macOS; the validator was not run for this release.

## Prerequisites

Node.js 22 or newer for the inspector. Python 3 and `pip install vcon` for the validator.

## Commands

```sh
cd vcon
node inspect.mjs sample.json
node inspect.mjs sample-fwd-shape.json
# validator
pip install vcon
python3 validate.py your-call.vcon.json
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
- `ModuleNotFoundError: vcon`: run `pip install vcon` for the validator.
- A field is missing: versions differ. FWD call records say 0.0.1 and the starter agent writes 0.5.0.

## Recipes and projects

### Create a vCon call journal

Recipe: https://voiceaibuilder.dev/cookbook/vcon-call-journal  
Project: https://voiceaibuilder.dev/projects/vcon-call-journal

- Prerequisites: A completed test call, a vCon starter and a safe sample.
- Expected result: You have a portable conversation record that another approved step can understand.
- Next experiment: [Test the agent with people who do not follow the script](https://voiceaibuilder.dev/cookbook/ten-difficult-callers)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev
