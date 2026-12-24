# Jump or Pass: final build spec

Vanilla HTML/CSS/JS modules, no build step, no network requests at run time, no libraries. Everything ships from `docs/`. Start from `design/a` (the winner of a blind comparison): keep its results-sheet look, Barlow Semi Condensed, blue pen, hand-drawn marks. Copy its fonts into `docs/fonts` with the font licence.

## Files
- `docs/js/model.js`  READ ONLY. `make(params,{noTiring}).decide(heights, cells, at, goal)` -> `{jump, pass, clear, miss}`; goals `{type:'reach', i}` and `{type:'mark'}`.
- `docs/data.js`  READ ONLY, `export const PARAMS` and `export const MOMENTS` (written by the lead; use `design/sample.json` shapes until it appears, see field list below).
- yours: `docs/index.html`, `docs/css/*.css`, `docs/js/app.js`, `docs/js/marks.js`, `docs/js/play.js`, `docs/js/meet.js`, `docs/js/verdict.js`, `docs/fonts/*`.

A MOMENT: `{id, meet, event:'HJ'|'PV', sex:'M'|'W', key, athlete, short, heights[], at, before[] (athlete's cells when they had to decide), after[] (their finished cells), did:'jump'|'pass', field:[{name, cells[], place}], place, note, source}`. `note` is one or two finished sentences: print it as given.

## Verdict (one shared function, `verdict.js`)
Run `decide` with both parameter sets, `PARAMS[key]` and `PARAMS[key+'_flat']`. Show counts from the average of the two, as whole numbers in 100. Answer 'jump' or 'pass' only if both sets agree on the side AND the averaged whole numbers differ by 2 or more; otherwise 'close'.
Never state a certainty the numbers don't have. Word the result as "Passing gave the better chance of clearing 2.34 or higher: 7 in 100, against 3."

## Screen 1: real moments (the page opens here, on the first question, with no landing page)
Changes to design A, all required:
1. Phone: the athlete's own row and Jump / Pass come directly under the question; rivals below.
2. After choosing, the result is the biggest thing on screen and sits directly above the two hundred-mark grids.
3. Say why in one line: jumping means clearing this bar and then the next; passing means only the next one, with fewer tries. Use the real heights and tries left.
4. Legend near the sheet: O cleared, X missed, – passed, r retired.
5. No icons beside the words Jump and Pass.
6. A small strip drawn to true scale shows the bars around the decision (e.g. 2.33 and 2.34 one centimetre apart) with a labelled 5 cm (or 20 cm in the vault) scale mark.
7. Phone: Jump, Pass and Next all sit in the same fixed area at the bottom so the thumb never moves. Nothing else may be covered by it.
After the choice show what the athlete really did and `note`. If the athlete jumped and the player passed, or the reverse, say so plainly; never call a choice "correct" because of how it turned out.
Last moment leads to screen 2. A quiet way to reach any moment directly.

## Screen 2: Your meet
A coach at the pit fills in their own card in under 30 seconds.
- Event (high jump, pole vault), Men/Women (say "Girls / women", "Boys / men").
- Bar heights: add, edit, remove; accept metres (1.78) or feet and inches (5-10, 5'10"), show whichever was typed. Must rise. Sensible starting card already filled in so the answer is live at once.
- Tap a cell to cycle/enter marks O X –, with an obvious way to undo. Only legal cards can be entered.
- "What do you need?" either "Clear a certain bar" (choose which one) or "Best height I can get".
- The answer is live, using the same verdict display. If the card has no decision to make (no misses yet, out, no next bar), say what to enter next.
- Keep the card in the URL hash so it can be shared or reloaded.
- State plainly: built from championship rounds; not tested on school meets.

## Screen 3: What the cards show
Three findings, each with one picture in the same visual language. Lead supplies the content in `docs/data.js` as `FINDINGS`. Leave a section for it plus a short "How it works" with credits, and a link to the source. Content slots only; do not invent text or numbers.

## Quality bar
- 1366x768 and 390x844 both designed, no horizontal scroll, text at least 14px, targets at least 44px, keyboard usable, visible focus, reduced motion respected, screen reader announces the result.
- Not allowed: gradients, glass, rounded card grids, pills, emoji, icon sets, purple, centred hero, fade-up on scroll, badges, footer slogans, taglines, "insights", and any sentence a coach would not say.
- No console errors.
