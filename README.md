<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-full-on-navy.svg">
  <img src="public/brand/logo-full.svg" alt="Planova. Speak your vision. Walk your home." width="440">
</picture>

**Find the mistakes in your house before you build it.**

> Status: in active development for SLAY HACKS 2026.

## The problem

Families spend their savings on a house they have only seen as lines on paper. Mistakes become visible after the concrete is poured: a guest washroom that opens through a bedroom, a neighbour's window facing yours, a car that doesn't fit in the porch.

## What Planova does

1. **Choose your real plot** on a satellite map, and see how much sun your neighbours leave on it
2. **Describe your family** by voice, chat or a short form
3. **Approve a floor plan**, with sizes in feet and metres
4. **Walk through the house** in 3D
5. **Test it for your own family**, and apply fixes that have been checked

**Try a sample house** on the first page needs no account, key or AI.

## AI suggests. Geometry proves.

AI turns a conversation into structured requirements. It doesn't invent dimensions. Plain geometry code builds the plan and runs the tests, and a fix is shown only after every test runs again: the problem must be gone and nothing else may get worse.

| Family test | How it is measured | It is a problem when |
|---|---|---|
| Your guest | The shortest walk through the doors, from the guest lounge to a washroom | Every route enters a private room |
| Your neighbour | Sight lines from estimated neighbour windows, through yours, into each bedroom | More than 20% of the room is visible |
| Your car | The porch against typical car sizes, with 0.6 m for the driver's door | A car doesn't fit |

These limits are our own design choices, not building regulations.

## Run it

You need Node.js 22.18 or newer.

1. `git clone https://github.com/Esh90/Planova.git` and open the folder
2. `npm ci`
3. Copy `.env.example` to `.env.local` and add the keys you have. Every key is optional
4. `npm run dev`
5. Open http://localhost:3000

`npm run check` runs the linter, type check, unit tests and production build.

| Without this key | What happens |
|---|---|
| Anthropic | Google, then Groq, answers the chat |
| All three AI keys | A short form fills the same brief |
| Deepgram | You type instead of speaking |
| Google Maps (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`) | Esri's satellite pictures appear on the map |
| ArcGIS | Address search is off. Enter coordinates or tap the map |
| Both map keys | A street map replaces the satellite pictures |

The Google key needs a Google Cloud project with billing and the **Map Tiles API**. It is visible in the browser, so limit it to that API and to your own web addresses.

The Deepgram key needs the Member role, because it issues short-lived tokens for the browser.

## How it is built

```
map ──────────► plot + neighbours ─┐
chat / voice ─► brief ─────────────┴► generateHouse ─► House ─► 3D view, floor plan
                                                        │
                                      family tests ◄────┤
                                           │            │
                                      checked fixes ────┘
```

- `src/core`: pure TypeScript for the house, family tests and fixes. No browser, network or AI
- `src/features`: one folder for each part of the screen
- `src/server`: AI providers, neighbour buildings, nearby roads and voice tokens. Secret keys stay here
- The AI can only act through four checked tools, and every edit goes through the geometry code

## Limits

- Planova makes concept plans, not construction drawings. It doesn't check land ownership, structural safety or local building rules. Have a licensed engineer or architect review any plan.
- Neighbour heights, neighbour windows and a 7 ft boundary wall are estimates. Tap a building on the map to correct its floors.
- Where OpenStreetMap has no houses, Planova shows typical ones and says so.
- Voice is sent to Deepgram and chat to an AI provider. We don't store either on our own servers.

## Team

Esha Shabbir and Abeera Amir

## Credits

See [CREDITS.md](CREDITS.md).
