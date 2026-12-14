# 耶和華見證人聚會模擬器 3D

A first-person, unofficial fan parody in Traditional Chinese and English. The hall, characters, meeting material and music are fictional. This project has no affiliation with any religious organization.

## Run locally

From the repository root, run

```sh
python3 -m http.server -d site
```

Open [localhost on port 8000](http://localhost:8000/) in a WebGL 2 browser. For port 8123, use `python3 -m http.server 8123 -d site`. The site uses native modules and an import map. No package installation or build step is needed.

## Play

Choose Normal (about nine minutes) or Fast (about four minutes). Both cover 6:45 PM to 8:45 PM. Sound starts muted. Use the globe to switch languages.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | WASD | Left joystick |
| Look | Click the scene, move mouse, Esc to release | Drag on the right |
| Talk | E near a speaker | Talk |
| Choose a reply | 1, 2 or 3 | Tap a reply |
| Leave a conversation | Q or Esc | Leave |
| Sit or leave a seat | E near an empty seat | Sit or Stand |
| Raise hand | H | Raise hand |
| Skip current segment | N | Skip |
| Toggle sound | M | Speaker button |

A seated player stands automatically for songs and prayers and returns to the seat afterward. During the discussion, raise your hand once per question. The segment timer pauses for microphone delivery and your choice of comment. Click the scene again after answering to resume mouse look.

## Pre-meeting fellowship

Start on the porch and walk through the open doors. The attendant and seven groups have bilingual conversations in `site/js/dialogues.js`. A gold speech bubble marks an unfinished conversation. Each group counts once toward your conversation total and friendliness score. The clock keeps running while you talk.

Guests arrive and take their seats over 150 seconds on Normal or 65 seconds on Fast. At 7 PM, or when you skip fellowship, the seating announcement closes any open chat. Take a seat to start the opening song. After 35 seconds, or if you skip the announcement, the game seats you in the nearest free chair.

## Publish with GitHub Pages

Publish the **contents** of `site/` at the root of a dedicated Pages branch, preserving the subdirectories. In repository Settings → Pages, choose **Deploy from a branch**, that branch, and **/(root)**. Alternatively, use GitHub Actions to upload `site/` directly as the Pages artifact. Relative URLs support a project URL such as `https://USERNAME.github.io/REPOSITORY/`.

The service worker caches the shell on HTTPS or localhost. Increment the version in `site/sw.js` when updating cached files. Close old tabs and reopen to use an installed update. On iPhone, use Safari’s Share → Add to Home Screen.

## Development

Run `node --test tools/test-fellowship.mjs` to check the timers, meeting sequence and dialogue branches.

The console hook is always available. For example, to try a seated comment from the title screen, run

```js
const sim = window.__jw
sim.action('start')
const seat = sim.seats.find(s => !s.filled)
sim.teleport(seat.x, seat.z + 0.72)
requestAnimationFrame(() => {
  sim.action('sit')
  for (let i = 0; i < 5; i++) sim.skip()
  sim.action('hand')
})
```

During fellowship, `sim.talkTo(sim.npcs[0].id)` moves you to the attendant. Run `sim.choose(0)` twice to pick the first option each time. Choices are zero-based. Check `npc.available` and `npc.talked` in `sim.npcs` for other speakers.

Inspect `sim.state` for meeting progress and `sim.player` for position and seat. Coordinates are in hall units, with negative Z toward the stage. The meeting schedule lives in `site/js/meeting.js` and translations in `site/js/i18n.js`.

## Credits

Characters and animations come from the [Ultimate Animated Character Pack](https://quaternius.com) by Quaternius (CC0 1.0 Universal). See [CREDITS.md](CREDITS.md) for the GLB source, processing and licenses.

Three.js r187 and its examples addons, © Three.js authors, MIT license, are vendored in `site/vendor/`. Hall geometry and screen graphics are generated locally. Web Audio synthesizes the placeholder tune and ambient sound. The PNG icons are included. To regenerate them, run `python3 tools/make_icons.py` with Pillow installed.
