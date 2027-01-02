# Hear the Words

Use a local speech-recognition implementation to transcribe a controlled recording without sending the audio to a cloud speech API. Choose a solution that matches the device and license. TinyASR is one current example, not the only choice.

A local model can reduce cloud dependence and keep audio on the device, but it still has limits. Accuracy changes with language, accent, noise and hardware. A local speech layer does not remove the need to design the agent, transport, tools, memory or tests. Read the license before distributing a model or library.

## Supported systems

Tested on macOS with Node.js 26.15.1, ffmpeg and whisper.cpp 1.9.1 (`ggml-base.en.bin`). Other systems are untested.

## Prerequisites

Node.js 22 or newer, ffmpeg, whisper.cpp (`whisper-cli`) and the `ggml-base.en.bin` model file.

## Commands

```sh
cd hear-the-words
ffmpeg -y -i sample.mp3 -ar 16000 -ac 1 sample.wav
whisper-cli -m /path/to/ggml-base.en.bin -f sample.wav -nt -np > transcript.txt
node compare.mjs said.txt transcript.txt
```

## Configuration

`said.txt` is what the recording says. `compare.mjs` lists the details it checks. It does not judge punctuation or capital letters; read the two lines it prints.

## Expected result

The recording is transcribed locally and you can explain the tradeoff between privacy, accuracy, speed and hardware.

A line for each of nine details, marked `ok` or `MISS`, and a count.

## Tests

```sh
cd hear-the-words && node test.mjs
```

Offline: the sample is present, and a wrong name and a lost "not" are both caught.

## Troubleshooting

- `whisper-cli: command not found`: install whisper.cpp.
- `failed to open` a model: check the path after `-m`.

## Recipes and projects

Project: https://voiceaiforthecurious.com/build/hear-the-words/  
Recipe ID: R-028  
Recipe: https://voiceaibuilder.dev/cookbook/local-speech-recognition

## License

Code: MIT (LICENSE). Documentation: CC BY 4.0 (LICENSE-docs). Third-party notices: THIRD-PARTY-NOTICES.md.

More at https://voiceaibuilder.dev

<!-- lessons -->
## Lessons that use this folder

No lesson uses it.
<!-- /lessons -->
