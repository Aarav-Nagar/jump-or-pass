# Jump or Pass

You have just missed. Do you jump again at this bar, or pass and take your last tries at the next one?

High jumpers and pole vaulters get about a minute to decide. Jump or Pass gives both choices as a count out of 100, so an athlete or coach can compare them.

- **Real moments:** eight decisions from Olympic, world and European finals. Choose first, then see what the athlete did and what the numbers said.
- **Your meet:** fill in your own card, bars and target. The answer updates as you tap.
- **What the cards show:** what 56,636 championship attempts say about passing.

## How it works

1. `tools/fetch.py` downloads results tables from Wikipedia and keeps each page's revision number.
2. `tools/parse.py` reads the cards and drops any that break the rules of the event. That leaves 9,187 cards from 568 rounds.
3. `tools/fit.py` estimates each athlete's level from their card so far, then the chance of clearing the next bar. It allows for tries already missed, tiredness and the drop seen after a carried miss.
4. `docs/js/model.js` works through every way the remaining tries could be used, in the browser.

The model was fitted on meets up to 2017 and tested on 2018 to 2026. It beat a simple table of averages in all four events. `test/parity.json` checks that the browser gives the same chances as the Python fit.

There are two versions of the model, one with tiredness and one without. **If they disagree, or the counts are less than 2 in 100 apart, the site says it is too close to call.**

## What it cannot tell you

- It has only seen championship rounds. It has not been tested on school meets.
- When athletes jumped again, it ran 2 to 4 in 100 too high on average (for example, 33 against a real 30 in the high jump after one miss). When they passed, it was within 3 in 100.
- It does not know about weather, injuries, run-up problems or a rival's nerves.
- Athletes choose when to pass, so those who passed may differ from those who stayed. The drop after a carried miss is a pattern in the results, not proof that passing causes it.
- A good choice can still end badly. The site never calls a choice right because of how it turned out.

## Run it

```sh
python -m http.server 8000 --directory docs
node --test test/*.mjs
sh tools/all.sh   # rebuilds every number; needs data/raw/pages.json from tools/fetch.py
```

There is nothing to install for the site. The tools need Python with NumPy, SciPy and pandas, and Node 20 or later.

## Credits

- Results: Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `data/rounds.json` and `docs/data.js` are adapted from those tables and shared under the same licence. Each moment links to the exact page version.
- Earlier work on this question: S. P. Ladany, "Optimal Starting Height for Pole-Vaulting" (1975), and M. Hersh and S. P. Ladany, "Optimal Pole-Vaulting Strategy" (1989).
- Type: Barlow Semi Condensed by Jeremy Tribby, SIL Open Font License.
- **AI help:** Claude wrote most of the code, the design and this text, directed by Aarav Nagar.
- Code: MIT.
