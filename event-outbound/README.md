# Outbound guard for a hackathon

Run outbound test calls only to numbers that team members or volunteers registered for this event.

1. In My Kitchen, open the event and download `allowlist.json`. Put it in this folder.
2. Check a number: `node guard.mjs check +15555550100`
3. Place a call with your own calling command: `node guard.mjs call +15555550100 -- your-call-command {number}`
4. Stop everything at once: `node guard.mjs stop`. Start again with `node guard.mjs resume`.

The guard enforces the allowlist, a wait between calls, a limit per number and the stop control. It does not place calls by itself.
Keep `allowlist.json`, `calls.json` and `blocked.log` private.

## Setup

Node 22 or newer, your own calling command, and the `allowlist.json` for your event.

## Expected result

A registered number is allowed; any other number is blocked.

## Recipe

https://voiceaibuilder.dev/hackathons/host

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
