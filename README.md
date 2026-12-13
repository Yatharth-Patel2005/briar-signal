# Briar Signal

Three hearts, a lantern, and a forest that follows you. Gather every amber light to open the gate. Save your pulse for the moment a root cuts off your escape.

**[Play Briar Signal ↗](https://briar-signal.vercel.app/)** · [Visit Night Arcade](https://yatharth-patel2005.github.io/Mosslight/arcade/)

## Play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Hold the direction buttons |
| Stun nearby roots | Space | Pulse |
| Pause or resume | Esc | Pause or Resume |

Start on **Lantern Trail** and clear eight stages. Each escape unlocks the next clearing. Pools slow you down and brambles cost a heart. Use the level picker to replay a stage and beat your time.

After **The Old Heart**, watch for blue fireflies. Each one instantly recharges a spent pulse once per run. You can leave them for later if your pulse is ready.

| Stage | Route tip |
| --- | --- |
| 6 · Firefly Bend | Follow the banks around the central pools and turn back toward the southern gate. |
| 7 · Split Hollow | Grab the middle light as you cross between the two banks. |
| 8 · Dawnspire | Sweep the outer trail for five lights and save a pulse for the central gate. |

Unlocked levels and records stay in the current browser on this domain. A different browser or website starts with a fresh record.

## Run locally

Serve the game from the repository root with `python3 -m http.server 8000 --directory public` and open [localhost:8000](http://localhost:8000/). No packages or API keys are required.

## How it works

- [Level layouts](public/levels.mjs) define the gate, lights, terrain and roots in each clearing.
- [Game rules](public/model.mjs) handle movement, collisions, damage and the lantern cooldown.
- [Canvas rendering](public/render.mjs) draws the forest. [The game controller](public/game.mjs) handles input, sound, timers and saved progress.

Run `node --test tests/briar-signal.test.mjs` with Node.js 22 or newer. The [tests](tests/briar-signal.test.mjs) cover the rules and play a route through every stage. Vercel runs the same checks before publishing the static files in `public/`.
