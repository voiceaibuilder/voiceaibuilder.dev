# An allowlist guard for hackathon test calls

Runs your calling command only for numbers on the event's allowlist, with a pause, a limit and a stop control. It does not place calls by itself.

## Supported systems

Node.js 22 or newer. Tested on macOS. Linux is untested.

## Prerequisites

Node.js 22 or newer, your own calling command and the `allowlist.json` for your event, downloaded from My Kitchen.

## Commands

```sh
cd event-outbound
node guard.mjs check +15555550100
node guard.mjs call +15555550100 -- your-call-command {number}
node guard.mjs stop      # block everything
node guard.mjs resume
```

## Configuration

`allowlist.example.json` shows the shape.

## Expected result

A registered number is allowed and any other number is blocked.

Keep `allowlist.json`, `calls.json` and `blocked.log` private.

## Tests

```sh
cd event-outbound && node test.mjs
```

Offline: a listed number is allowed, an unlisted one is blocked and stop blocks everything. No call is placed.

## Troubleshooting

- `Put the event's allowlist.json next to guard.mjs`: download it from My Kitchen.
- `Blocked: wait ... seconds`: the pause between calls is working.
- `Blocked: stopped by the host`: run `node guard.mjs resume` when you mean to.

## Recipes and projects

Used when you host: https://voiceaibuilder.dev/hackathons/host

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

No lesson uses it.
<!-- /lessons -->
