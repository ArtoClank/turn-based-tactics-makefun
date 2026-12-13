# Ashgrove Banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ArtoClank/turn-based-tactics-makefun/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ArtoClank/turn-based-tactics-makefun/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Five wardens hold a river ford against the Cinder husks. Ashgrove Banner
is a complete turn-based tactics game on a 12×9 grid across 2 maps
(Ember Ford, then the harder Sunken Court with a husk captain): an
initiative turn order you plan around, terrain that changes the plan —
ashwood cover (−25% to be hit), high ground (+12% aim), a river and
ruin walls that funnel both sides over one bridge — and five warden
classes whose abilities combine: the Banner Knight's Shield Bash stuns,
the Thorn Archer's Piercing Shot ignores cover, the Pyre Sage's
Cinderburst splashes clustered husks, the Grove Mender heals instead of
attacking, and the Ash Scout dashes. Every strike previews its damage,
hit chance, cover/hill modifiers and counterattack before you confirm;
misses tell you why ("miss — ashwood cover!"). The husk AI (six kinds:
husks, spitters, brutes, acolytes, runners, a captain) hunts your
wounded, stands in cover, and weighs counterattack risk. Win by wiping
the husk force; lose your squad and the banner falls.

## Play

Serve `game/` with any static file server and open `index.html`
(no network, no build step, no assets — art and sound are generated in
code). Keyboard and mouse: click a blue tile to move, hover/click a husk
to preview, click again or Enter to strike, Q arms the ability,
Tab inspects wardens, arrows/WASD move the cursor, Space waits,
Esc cancels, R restarts, N switches map, M mutes. Buttons on the right
panel do the same jobs with the mouse alone.

## Structure

- `game/src/main.js` — state, initiative turn flow, input, frame loop
- `game/src/board.js` — the 2 maps, terrain rules, movement/range maths
- `game/src/units.js` — 11 classes (5 wardens, 6 husks), squads, initiative
- `game/src/combat.js` — hit maths, damage preview, strike resolution
- `game/src/ai.js` — husk AI: best reachable shot, cover, wounded-hunting
- `game/src/render.js` — board, terrain, class silhouettes, overlays
- `game/src/hud.js` — turn-order strip, unit card, preview panel, log
- `game/src/audio.js` — synthesised WebAudio sound, no audio files
- `game/src/shots.js` — deterministic screenshot staging (`?shot=…`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`

Screenshots in `screenshots/` are real renders of the game in a browser
(`?shot=cover|preview|enemy|victory&seed=1` stages those moments).

## Entry

Built for the make.fun `best-turn-based-tactics-game-20261213-1600` bounty
("Make the best turn-based tactics game"). Original names, art and sound throughout.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
