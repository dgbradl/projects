# 🍺 Bottom Shelf

An isometric, browser-based **bar-management game**. You have bought a grimy
dive in a bad neighbourhood on a whim. Plan by day, open the doors, and watch
the night happen to you — then spend the takings turning the same four walls
into a legendary institution.

The city is modern and urban. The clientele is not: raccoons sharing a trench
coat, a pigeon running a protection racket, a T-rex whose arms can't reach
the glass, a ghost who drinks for the ritual of it.

Vanilla JavaScript + Canvas 2D. **Every pixel is drawn by code** — no image
files, no sprite sheets, no generated art. The audio is synthesised too.
Everything is generated from a seed, so `greasy-otter-42` is always the same
bar on the same block with the same regulars.

## Play

```sh
npm install
npm run dev        # → http://localhost:5173
```

`npm run build` writes a static site to `dist/`; `npm run preview` serves it.

**Controls:** drag to pan · scroll or pinch to zoom · click people and
furniture · `Space` pause · `1` `2` `3` speed · `H` round on the house ·
`B` break up a fight · `R` rotate · `M` move · `Esc` cancel · `F` re-centre.
It plays on a phone too: the panel becomes a bottom sheet. The ✨ button in the top bar switches the expensive lighting
(bloom and colour grade) off and on; the game also turns it off by itself if
frames are running slow.

**The whole block is pixel art.** The cast, the furniture, the floor and
walls, the street and everything parked on it, the buildings, the far skyline
and the moon are all drawn as high-resolution pixel art — hard edges, a
limited palette, one shared grid of pixels. Light is not: the glows, shadows,
haze, clouds, weather and smoke stay soft, and are laid over the pixels. The ☰
menu cycles the art style: fine pixels (the default), chunkier pixels, or the
original smooth hand-inked look. Your choice is remembered.

## How it works

Each day is two halves.

**By day you plan.** Stock drinks and set prices, hire from a pool of
questionable candidates, place and move furniture on the floor grid, fix what
is broken, scrub what is sticky, book a band or a special night, and check
the forecast for the weather and the day of the week.

**By night you watch.** Guests arrive, queue, find a seat, order, drink,
tip, dance, start fights and leave — each with a mood you can click on to
read. Two or three times a night something *happens* and you pick how to
handle it. It is still your bar, though: buy the room a round, wade into a
fight before the furniture suffers, slip a sulking guest one on the house,
or show a troublemaker the door.

**At closing time you get the books** — and a list of what guests grumbled
about (the wait, the prices, the smell), each with a hint at the fix.

| System | What you manage |
| --- | --- |
| **Drinks** | 12 drinks across beer, spirits, wine, cocktails and things that glow. Stock, prices, and what is on the menu — charge too much for the crowd and they sulk. Prices follow the going rate until you decide you know better |
| **Floor** | 45 pieces of furniture and decor on a grid: bars, stools, booths, pool tables, jukeboxes, a stage, wall art, lighting. Layout matters — guests path around it and need a seat |
| **Staff** | You tend bar yourself. Hire bartenders, servers, bouncers and janitors, each with speed, charm, grit and a wage. Not all applicants are human |
| **Upkeep** | Grime builds every night; leaks, flickering signs and worse turn up on their own |
| **Guests** | 22 archetypes with their own tastes, budgets, patience and nonsense. Treat them well and some become named regulars |
| **Events** | 24 mid-night dilemmas, from health inspections to time travellers, each with choices and consequences |
| **Renovation** | Floors, walls and signs, then knocking through into next door for more room |
| **Money** | Rent, wages, a loan shark who is an actual shark |

### One bar, five lives

The bar never moves; it transforms. **Class** (what you have built) and
**reputation** (how the nights go) together unlock the next tier, and with
it new drinks, furniture, staff and a richer, stranger crowd:

1. **Grimy Dive** — the floor is load-bearing grime
2. **Neighborhood Joint** — people come here on purpose
3. **Cocktail Lounge** — drinks have garnishes; the rent has noticed
4. **City Hotspot** — there is a line outside
5. **Legendary Institution** — you win; keep playing as long as you like

Run out of money, or fail to pay back The Fin, and the bar closes for good.
The game saves itself to the browser every morning and after every change.

## Development

```sh
npm run lint       # ESLint
npm test           # Vitest: generation, layout, the night sim, owner actions, balance guards, saves, every character pose, the pixel-art pass and its sprite cache
npm run build      # production build
npm run test:e2e   # Playwright: boots the build and plays a full night
```

If Playwright can't find a browser, point it at one:
`PW_EXECUTABLE=/path/to/chromium npm run test:e2e`.

Two dev pages are served by the dev server alongside the game:

- `scene.html` — the renderer on its own. `?seed=demo&night=120&tier=2&zoom=2`
  jumps straight to a busy night; `floor`, `wall`, `cash` and `rep` work too.
  `chars=smooth` turns the pixel art off, `grain=2` makes it chunky and
  `px=1.5` pins its density; `weather=rain` and `special=saucer` set the sky.
  `clear=1` empties the room and `items=pool,0,3;stool,1,2` /
  `walls=tv,N,5` refill it, for looking at furniture. `anim=1` keeps it
  moving.
- `sheet.html` — the character art sheet: every kind in every pose.
  `?lineup` for the cast photo, `?only=wizard,ghost`, `?z=4` to zoom,
  `#anim` to animate, `?pixel=1.7` to see them as pixel sprites at that many
  art pixels per unit.

### Layout

| File | What lives there |
| --- | --- |
| `src/game.js` | The whole simulation: day actions, the night tick, patrons, staff, brawls, money, tiers, saves. No DOM — it runs headless in the tests |
| `src/gen.js`, `src/defs.js`, `src/events.js` | Procedural generation and the data it draws on: names, layouts, looks, drinks, furniture, archetypes, events |
| `src/grid.js`, `src/rng.js` | Floor grid, placement rules and pathfinding; the seeded random number generator |
| `src/render.js` | The frame: cached city and ground layers, depth-sorted scene, shadows, night lightmap, glows, bloom, weather and colour grade. In pixel mode it also decides how the block is cut into sprites: a building each, the street as a mosaic of tiles, the skyline as parallax strips |
| `src/city.js`, `src/street.js`, `src/shell.js`, `src/items.js`, `src/tex.js` | Drawing the skyline and buildings, the street and its props, the bar's walls and floor, the furniture, and procedural textures |
| `src/charkit.js`, `src/people.js`, `src/critters.js`, `src/chars.js` | Characters: a small rig (two-bone IK limbs, shading, faces, glassware), the humans and their outfits, and everyone else |
| `src/pixel.js` | The pixel-art pass: a drawing is resampled onto a coarse grid (each art pixel takes the colour most of it is covered by) and snapped to a small palette; figures also get an outline. Everything that stands still — furniture, walls, floor, street, buildings — is kept as sprites on one world-wide pixel grid, each repainted only when something it actually read (the clock, night, the music) changes. The city keeps a day and a night version of each piece and paints the one not on show in spare frames, so nightfall does not stall. Still no image files — the same code-drawn art, re-rasterised |
| `src/ui.js`, `src/main.js`, `src/audio.js` | DOM panels and modals, the game loop and input, synthesised sound |
