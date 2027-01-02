# A first Pipecat scenario

Pipecat is an open-source Python framework for real-time voice agents. You create the project with Pipecat's own tool; this folder adds the key names and one scripted test.

## Supported systems

Python 3.11 to 3.14 and uv, as Pipecat's documentation states. Source-documented: VoiceAIBuilder has not run it.

## Prerequisites

Python 3.11 to 3.14, uv, a microphone, API keys for Deepgram, OpenAI and Cartesia, and for the test step Ollama with `ollama pull gemma4:12b`.

## Commands

```sh
uv tool install "pipecat-ai[cli]"
pipecat init quickstart
cd pipecat-quickstart
cp .env.example .env   # add your three keys
uv sync
uv run bot.py
# open http://localhost:7860/client and select Connect
# with the bot running, from a second terminal:
mkdir -p scenarios && cp ../pipecat/scenarios/first_scenario.yaml scenarios/
pipecat eval run scenarios/first_scenario.yaml
```

## Configuration

`.env.example` holds the three key names with no values. `scenarios/first_scenario.yaml` is one scripted test.

## Expected result

A voice bot answers you in the browser and stops speaking when you talk over it. The scenario reports one pass.

These steps follow https://docs.pipecat.ai/pipecat/get-started/quickstart and https://docs.pipecat.ai/pipecat/evals/quickstart, checked December 29, 2026.

## Tests

```sh
cd pipecat && node test.mjs
```

Offline: the files are present and the example settings hold no keys. The real check is the scenario, run with `pipecat eval run`, which needs your three keys and Ollama with `gemma4:12b`.

## Troubleshooting

- The bot does not start: read the terminal for a missing key.
- It cannot hear you: allow the browser microphone.
- The first start is slow: models are downloading.
- The scenario cannot connect: the bot must be running and include the eval transport.

## Recipes and projects

Project: https://voiceaiforthecurious.com/build/open-source/

### Build a voice pipeline you can see

Recipe ID: R-027  
Recipe: https://voiceaibuilder.dev/cookbook/build-with-pipecat  
Project: https://voiceaibuilder.dev/projects/build-with-pipecat

- Prerequisites: A desktop or laptop, a project folder, a code editor, a terminal, Python in a supported version, a microphone or headset, a model provider, speech services and a browser transport.
- Expected result: The browser agent speaks, answers one bounded question and gives you enough evidence to explain the pipeline from microphone to speaker.
- Next experiment: [Browser to SIP](https://voiceaibuilder.dev/cookbook/browser-to-sip)

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

- LP-P023, Lesson 23: [Build a voice pipeline you can see](https://voiceaibuilder.dev/projects/build-with-pipecat)
<!-- /lessons -->
