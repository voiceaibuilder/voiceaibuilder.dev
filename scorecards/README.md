# Blank test scorecards

Write what you expected, what happened and whether it passed.

## Supported systems

A text editor. The offline check uses Node.js 22 or newer.

## Prerequisites

A text editor.

## Commands

```sh
cp scorecards/scorecard.json my-first-test.json
```

## Configuration

`scorecard.json` is one blank card. `ten-callers.json` lists the ten.

## Expected result

A filled scorecard says what you expected, what happened and whether it passed.

`ten-callers.json` lists ten difficult callers to try.

## Tests

```sh
cd scorecards && node test.mjs
```

Offline: both files are valid JSON and there are ten callers.

## Troubleshooting

- The file will not parse after editing: check for a missing comma or quote.

## Recipes and projects

### Test the agent with people who do not follow the script

Recipe ID: R-012  
Recipe: https://voiceaibuilder.dev/cookbook/ten-difficult-callers  
Project: https://voiceaibuilder.dev/projects/ten-difficult-callers

- Prerequisites: An agent, ten caller situations and a simple scorecard.
- Expected result: The agent does not need to satisfy every caller request. It should recognize the situation, explain what it can do, ask a useful follow-up, hand off or end cleanly. It should never invent a tool result or trap the caller in a loop.
- Next experiment: [Find the latency in the call](https://voiceaibuilder.dev/cookbook/latency-detective)

### Learn what each open layer contributes before you assemble the stack

Recipe: https://voiceaibuilder.dev/cookbook/open-source-and-real-world-builds  
Project: https://voiceaibuilder.dev/projects/open-source-and-real-world-builds

- Expected result: You can show where the call enters, where signaling goes, where media goes, where the agent runs, which tool is called and what evidence proves the result. You can remove one component and explain what stops working.
- Next experiment: [Browser to SIP](https://voiceaibuilder.dev/cookbook/browser-to-sip)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P019, Lesson 19: [Test ten difficult callers](https://voiceaibuilder.dev/projects/ten-difficult-callers)
<!-- /lessons -->
