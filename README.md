# Lanternfall Vale
[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/phoenix-714/lanternfall-vale/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/phoenix-714/lanternfall-vale/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

A complete, original open-world game that runs offline in a desktop browser
from its own static files. At dusk in a valley of five dark lighthouses, you
are a small orange-cat courier with a red scarf and a starfire lantern. Follow
the glowing route across the island — village, great tree, pine forests, a
river, a snow-capped north — gather scattered starfire, and light all five
lighthouses as dusk settles.

For the full R0–R50 development overview in Chinese, see [开发说明](DEVELOPMENT_SUMMARY_CN.md). The individual round notes are in [CHANGELOG.md](CHANGELOG.md).

## Touch controls

Use a browser with WebGL and Pointer Events. To keep scripts together when
opening from a phone file manager, run `python tests/standalone.py Vale.html`
from the repository root and open the resulting self-contained page.

Use the left stick to walk, push it farther to run, and drag the scenery to look
around. Pinch to zoom. The lower right action changes between lighting a beacon,
sending the letter and reading mail. Use pause to recenter or take a photo.
Tap the scenery once to leave photo mode. Export progress before changing files
because local browser storage can be scoped to a file path.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network requests; everything loads from `game/`.

- **WASD / arrows** — walk
- **Shift** — sprint
- **Space** — jump
- **Drag mouse** — orbit camera, **wheel** — zoom
- **E** — light a lighthouse when close

The HUD shows the quest, lit towers, starfire count, and a vale map with the
route, landmarks, and your position.

## Build / dossier

Node 22.18+:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
using `vendor/makefun-game.ts` from the make.fun kit, unchanged.

## Tech

Hand-written procedural world (value-noise island terrain with vertex-colour
biomes, instanced pine forest, village, great tree, five striped lighthouses,
glowing route stones and lantern poles, fireflies) rendered with a vendored
Three.js build (`game/vendor/three.min.js`, MIT). The courier, animation,
quest, minimap, and HUD are original code in `game/src/`.

## License

MIT — see `LICENSE`. Three.js is MIT-licensed by its authors; the make.fun
kit file `vendor/makefun-game.ts` is included unchanged as the contest
requires.

## Local playtest
Play at your own pace. The ring marks the suggested next tower. Each star
brightens the lantern. Once all five towers shine the map reveals every
remaining spark. No deadline or minimum star count.
Run the regression from the repository root with Python Playwright installed:
`CHROME=/path/to/chromium python tests/offline.py`. This uses file URLs,
an offline context and controlled simulation steps between rendered frames.

Press Esc for pause, Return to village or lighter graphics. Continue restores
the latest checkpoint in this browser. Collecting, lighting, pausing and
leaving the page save progress where localStorage is available. Moving the
folder or changing browsers may give you a fresh save. New Journey requires
a second click to replace the current save. Screenshot presets never save.
Optional epilogue: after five lights and at least 12 stars, press E beneath the Great Tree to release the floating letters.
M opens the map. Pick one of seven landmarks or Follow quest to clear a custom destination.
P toggles the HUD. tests/live.py exercises normal animation and browser input. The playtest directory holds development captures, separate from the four current showcase screenshots.


## Development checks

Four current showcase images live in `screenshots/`; their source captures live under
`playtest/`. The original three screenshots remain in Git history. See `试玩说明.txt` for controls in Chinese. Press B to read letters,
R to recenter, I/J/K/L for keyboard orbit and Esc to configure motion or
export progress. Import a portable JSON save from the title screen.

With Node 22.18+, Python Playwright and the CHROME environment variable set
to a Chromium executable, test a local archive from the repository root:

```sh
git archive -o ../Lanternfall-playtest.zip HEAD
python tests/verify_archive.py ../Lanternfall-playtest.zip
```

The check validates the archive against the clean checkout, extracts to a
temporary Unicode path, builds a local dossier, tests terrain and route
clearance, and opens the offline page in Chromium. The long journey uses
controlled inputs with drawing skipped between key frames. The short live
test runs the normal animation loop with real browser mouse and key events.
No publishing steps are included.
