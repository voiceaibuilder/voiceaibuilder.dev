# A practice receptionist with a memory you can see

You type what the caller says. Five made-up businesses answer: a shop, a vet clinic, a pizza counter, an airline and Jeff's Donut Shop. Each call ends in a new vCon file, and the next call reads the earlier ones before it says anything. It places no phone call, and it uses made-up data only.

## Supported systems

Node.js 22 or newer. Tested on macOS. Other systems are untested.

## Commands

```sh
cd receptionist-desk
node desk.mjs simple                 # 1. a short greeting and one answer from the source
node desk.mjs vet                    # 2. pets and vaccination reminders
node desk.mjs pizza                  # 3. a pickup order
node desk.mjs airline                # 4. a reservation change, code PP123
node desk.mjs donut                  # 5. call-ahead ordering
node desk.mjs simple                 # stock: "do you have the blue mug"
node desk.mjs vet                    # 6. "book monday 10": reads the calendar, books nothing
node desk.mjs vet --write            # 7. "book monday 10", then "yes": one confirmed booking
node ../vcon/inspect.mjs records/*.vcon.json   # 8. read what was recorded
```

Type `/end` to hang up.

## During a call

- `/memory` shows what was recalled from earlier calls.
- `/ignore` sets earlier calls aside for this call only. Nothing is deleted, and the record says you used it.
- `--caller 10002` calls as a different made-up number. Caller ID helps find a record. It does not prove who is calling.

## Files

`scenarios.json` holds each business's words. `calendar.json` is a made-up calendar; change a slot back to `open` to try again. `inventory.json` is a made-up stock list that is only read. `records/` holds the vCons and is not committed.

## Expected result

A returning caller is asked to confirm what was remembered. Nothing is ordered, changed or booked until you say yes. Without `--write` the calendar is only read.

## Tests

```sh
cd receptionist-desk && node test.mjs
```

## Troubleshooting

- `unknown scenario`: use simple, vet, pizza, airline or donut.
- The greeting mentions an old call: that is the memory. Type `/ignore`.
- `monday 10 is taken`: set it to `open` in `calendar.json`.

## License

Code: MIT. Documentation: CC BY 4.0. More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P022, Lesson 22: [Reconnect after a dropped call](https://voiceaibuilder.dev/projects/reconnect-after-drop)
- LP-P027, Lesson 27: [Build a fictional receptionist](https://voiceaibuilder.dev/projects/receptionist)
- LP-P028, Lesson 28: [Connect receptionist to a calendar](https://voiceaibuilder.dev/projects/confirm-an-appointment)
- LP-P029, Lesson 29: [Make a reservation from a small list](https://voiceaibuilder.dev/projects/make-a-reservation)
- LP-P030, Lesson 30: [Check inventory without guessing](https://voiceaibuilder.dev/projects/check-inventory)
<!-- /lessons -->
