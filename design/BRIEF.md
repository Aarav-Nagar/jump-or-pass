# Brief: one screen of "Jump or Pass"

**What it is.** In high jump and pole vault you get three misses in a row and you are out. After a miss you may *pass*: skip the rest of this height and carry the attempts you have left to a higher bar. The site puts you in the real moment of a championship final: "You are Gianmarco Tamberi. Rome, 2024. You have missed 2.33 twice. One jump left. Take it here, or carry it to 2.34?" You choose, then see what the athlete did and what 56,713 real attempts say. A second part (not in this mock-up) lets a coach fill in their own card at a meet.

**Who uses it.** High-school and college jumpers and their coaches, on a phone at the pit; judges of a sports analytics contest on a laptop.

**Marks on a card.** `o` cleared, `x` missed, `-` passed, `xo` cleared on the second try, `x-` missed once then passed, `r` retired. `''` not reached. Three misses in a row ends the day.

**Data.** `design/sample.json` holds six real moments (heights, the athlete's card at the decision and afterwards, rivals). `placeholder_jump` and `placeholder_pass` are placeholder chances of clearing the next bar or higher; treat them as real numbers in the mock-up. Do not invent any other facts, quotes or numbers.

**Build.** One self-contained page in your folder (`index.html`, plus css/js files if you want), working: at least Tamberi 2024, Nedasekau 2020 and Murto 2022 playable, choose → reveal → next. Plain HTML/CSS/JS, SVG or canvas. No framework, no CDN, no web requests except fonts you download into the folder from Google Fonts' GitHub (OFL). Load data by copying what you need into a js file.

**It must not look AI-made.** Banned: gradient heroes, purple/blue gradients, glass, glow, rows of rounded cards, stat tiles, pill badges, emoji, icon sets, a centred headline with two buttons, small uppercase letter-spaced labels above headings, fake testimonials, filler copy, dark mode with one neon accent, cream background with a serif and terracotta. The picture of the sport or the object is the interface, not decoration beside panels.

**Craft floor.** Real hierarchy: at most 2 typefaces, 4 text sizes, 3 colours plus neutrals, one light source if anything has depth. Body text at least 16px. Everything lined up on purpose. Motion explains something (the bar rising, the jump, the mark being written) and stops under `prefers-reduced-motion`. Keyboard works, focus is visible, contrast passes AA. Works at 1366x768 without scrolling to the choice, and at 390x844 with the choice within thumb reach.

**Read first:** `C:/IT/02_Projects/Hackathons/design-refs/impeccable-craft-floor.md` and `C:/IT/02_Projects/Hackathons/design-refs/taste-craft.md`.

**Check your own work.** Screenshot with Playwright at 1366x768 and 390x844, before and after a choice, look at the pictures, and fix what is weak at least twice. Launch: `createRequire('C:/IT/02_Projects/Hackathons/year-two/package.json')('playwright')`, `chromium.launch({executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1255/chrome-win64/chrome.exe'})`. Open the page with a `file://` address or a small local server on your own port. Save the final four as `shot-desktop.png`, `shot-desktop-after.png`, `shot-phone.png`, `shot-phone-after.png` in your folder.

**Rules.** Write only inside your own folder. Do not commit, push, publish or start other agents. No real logos or photos. Reply in under 150 words: what you copied from which real reference (name concrete properties), and what is still weak.
