# Call from your browser with rvoip

    Chrome -> rvoip gateway -> relay -> FWD -> whoever answers

rvoip is the open-source VoIP 3 library: https://github.com/eisenzopf/rvoip (see LICENSE.rvoip).

## You need
- git, Node 22 or newer
- on a Mac: `brew install rust opus`
- a FWD number and password, and a second number to call

## Steps
    cd voip3-gateway
    ./setup.sh
    cp .env.example .env      # fill in your FWD values and RELAY_TO
    node start.mjs
Open http://127.0.0.1:8770 in Chrome and press Call.

To answer the call with a starter agent, see ../sip-agent.

## Expected result

The browser page connects, the number you call can answer, and each side hears the other.

## Recipe

https://voiceaibuilder.dev/cookbook/browser-fwd-rvoip

## License

Code: MIT. Documentation: CC BY 4.0. See the LICENSE files at the top of the repository.
