# Jump or Pass

**You just missed in the high jump. Do you jump again at this height, or save your last tries for the next one?**

[**Open the site**](https://aarav-nagar.github.io/jump-or-pass/) · [Full details](DETAILS.md)

[Compare one miss with two](https://aarav-nagar.github.io/jump-or-pass/#findings/compare). Pick a rise, open a sample card and see the next decision before recording another miss; cells with fewer than 20 observed passes carry an explicit sparse-sample warning. In Your meet, toggle the countback helper when a rival leads on fewer misses at the current bar, or check whether the call reverses if the qualifying height shifts. Added December 28 with OpenAI Codex.

![A real final: choose to jump again or pass](design/final/play-desktop.png)

## What it does

High jumpers and pole vaulters get about a minute to make this choice. Jump or Pass shows how often each choice works out, as a count out of 100.

- **Real moments:** eight decisions from Olympic, world and European finals. Choose first, then see what the athlete did and what the numbers said.
- **Your meet:** put in your own results so far, the bars and your target. The answer updates as you tap.
- **What the cards show:** what 56,636 championship attempts say about passing, and a one-page card for the pit you can print.

## How it works

1. It reads results tables from Wikipedia: 9,187 athletes' score cards from 568 rounds.
2. It estimates how good an athlete is from the heights they have cleared and missed so far.
3. It works through every way the remaining tries could be used.
4. If the two choices are less than 4 in 100 apart, it says **too close to call**.

## How good is it?

We set it up on meets up to 2017, then checked it on finals from 2018 to 2026. Out of 100 times, how often did the athlete go on to clear a higher bar?

| | Real | Our number |
|---|---|---|
| High jump, jumped again | 20 | 22 |
| High jump, passed | 9 | 13 |
| Pole vault, jumped again | 21 | 19 |
| Pole vault, passed | 18 | 14 |

Passing is rare. The passed rows rest on only 54 high jump and 110 pole vault moments, so they are the least certain.

## Run it on your computer

There is nothing to install for the site.

```sh
python -m http.server 8000 --directory docs    # open http://localhost:8000
node --test test/*.test.mjs                     # Node 20 or newer
```

## Good to know

- It has only seen championship meets. It has not been tested on school meets.
- It does not know about weather, injuries or nerves.
- Athletes choose when to pass, so this can't prove that passing causes better or worse results.
- A good choice can still end badly, so the site never judges a choice by how it turned out.

## Credits

Results come from Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `data/rounds.json` and `docs/data.js` are adapted from those tables and shared under the same license. Earlier research and all sources are in [DETAILS.md](DETAILS.md). Font: Barlow Semi Condensed, SIL OFL.

**AI help:** Claude wrote most of the code, the design and this text, directed by Aarav Nagar. Code: [MIT](LICENSE).
