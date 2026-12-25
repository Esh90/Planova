<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-full-on-navy.svg">
    <img src="public/brand/logo-full.svg" alt="Planova. Speak your vision. Walk your home." width="440">
  </picture>
</p>

<p align="center"><b>Find the mistakes in your house before you build it.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-2E3B2F?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-2E3B2F?style=flat-square&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-strict-2E3B2F?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript, strict mode">
  <img src="https://img.shields.io/badge/three.js-3D-2E3B2F?style=flat-square&logo=threedotjs&logoColor=white" alt="three.js">
  <img src="https://img.shields.io/badge/MapLibre-maps-2E3B2F?style=flat-square&logo=maplibre&logoColor=white" alt="MapLibre">
</p>

Planova turns a real plot and a short conversation into a floor plan and a 3D house you can walk through. It then tests that house for your own family, and offers only fixes that it has tested.

## The problem

Families spend their savings on a house they have only seen as lines on paper. The mistakes show up after the concrete is poured: a guest washroom reached through a bedroom, a neighbour's window facing yours, a car that doesn't fit in the porch.

## See it

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/floor-plan.jpg" alt="Floor plan with sizes, beside three suggested layouts"><br><b>The floor plan.</b> Layouts for your plot, best fit first.</td>
    <td width="50%" valign="top"><img src="docs/images/house-3d.jpg" alt="The same house in 3D on satellite ground, with its test results"><br><b>The house in 3D.</b> On its real plot, among the buildings around it.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/test-problem.jpg" alt="Red sight lines from a neighbour's window into the main bedroom"><br><b>A problem.</b> A neighbour can see 42% of the main bedroom.</td>
    <td width="50%" valign="top"><img src="docs/images/test-fixed.jpg" alt="The same bedroom with a privacy screen and green lines marked Fixed"><br><b>Fixed.</b> A privacy screen breaks the view, and every test ran again.</td>
  </tr>
</table>

## How it works

![User flow: pick a plot, describe your family by voice, chat or form, see plans, approve one or ask for a change, walk in 3D, run the tests, apply a fix and test again until all is clear](docs/images/user-flow.png)

1. **Pick a plot.** Search for a place on the satellite map and choose a plot of 25 × 45, 35 × 65 or 50 × 90 ft, or enter your own size.
2. **Describe your family.** Speak, type or fill in a form. Anything you don't mention gets a default that is marked as assumed.
3. **See plans.** Compare layouts made for your plot, with sizes in feet and metres. Ask for a change and the plan is redrawn.
4. **Walk in 3D.** Look from outside, walk inside or follow a person. Change the style and the time of day, or measure any distance.
5. **Run the tests and apply a fix.** See each problem on the house itself, choose a fix, and undo it if you change your mind.

## AI suggests. Geometry proves.

The AI understands what you ask for. It never draws the plan. Ordinary geometry code builds every layout, checks every change and runs every test.

| Family test | What is measured | It is a problem when |
|---|---|---|
| **Your guest** | The shortest walk from the guest lounge to a washroom | Every route goes through a private room, or there is no route |
| **Your neighbour** | Sight lines from the neighbours' estimated windows into each bedroom | More than 20% of a bedroom is visible from one window |
| **Your car** | The porch against typical car sizes, with 0.6 m to open the driver's door | The car doesn't fit |

A fix is offered only if it solves the problem and makes no other test worse. Each one is tried on a copy of the house first, and shown with its trade-off.

These limits are our own design choices, not building regulations.

## Architecture

![Architecture: the browser and the server share one core of layouts, geometry, tests and fixes. The server connects to Deepgram, Claude, Gemini, Groq, OpenStreetMap and the Islamabad data. Live voice and maps go straight from the browser to their services](docs/images/architecture.png)

- **Core** is plain TypeScript with no AI, network or screen code. The browser and the server run the same code, so they apply the same rules.
- **Browser** holds the design. It creates the layouts, runs the tests and draws the map, floor plan and 3D house.
- **Server** keeps the secret keys. It handles the AI chat, neighbour buildings, nearby roads and voice tokens. There is no database and no sign-in.
- **AI chat** tries Claude, then Gemini, then Groq, and moves on if a provider doesn't start answering within 4 seconds. If none can answer, the form takes over. The AI can act only through six tools, whose inputs are always checked, and a change that breaks a geometry rule is rejected.
- **Voice** goes straight from the browser to Deepgram, using a token the server requests that expires after 30 seconds.
- **Islamabad data** covers the Islamabad Capital Territory: buildings, roads, land use and open plots, prepared from open map data. The browser reads these files too. Elsewhere, buildings come live from OpenStreetMap.

| Part | Built with |
|---|---|
| App | Next.js, React, TypeScript, Tailwind CSS, Zustand, Zod |
| Map | MapLibre GL JS, Esri or Google satellite pictures, OpenStreetMap, Photon and Nominatim search |
| 3D | three.js, React Three Fiber, drei, SunCalc |
| AI and voice | Vercel AI SDK, Claude Haiku, Gemini Flash-Lite, gpt-oss-120b on Groq, Deepgram Nova-3 |

```
src/core       layouts, geometry, family tests and fixes
src/features   one folder for each part of the screen
src/server     AI, neighbours, roads and voice tokens
src/app        pages and API routes
```

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/Esh90/Planova.git
cd Planova
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Every key in `.env.local` is optional:

| Key | Without it |
|---|---|
| `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `GROQ_API_KEY` | The next AI provider answers. With none of the three, you use the form |
| `DEEPGRAM_API_KEY` (needs the Member role) | You type instead of speaking |
| `NEXT_PUBLIC_ARCGIS_API_KEY` | No satellite ground in 3D. The map uses Google's pictures, or a street map |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (not in `.env.example`, add it yourself) | The map uses Esri's satellite pictures, if the ArcGIS key is set |

Keys that start with `NEXT_PUBLIC_` are visible in the browser, so limit them to your own web addresses.

`npm run check` runs the linter, type check, unit tests and production build. GitHub Actions runs the same checks on every pull request.

## Limits

- Planova makes concept plans, not construction drawings. It doesn't check structural safety or local building rules. Have a licensed engineer or architect review any plan.
- An open plot on the map is not proof of who owns it, or that it is for sale or approved for building.
- Neighbours' windows, unmapped building heights and a 7 ft boundary wall are estimates. You can correct a neighbour's floors on the map.
- Outside Islamabad, where no houses are mapped, Planova shows typical ones and says so.
- Voice is sent to Deepgram, and chat to an AI provider: Anthropic, Google or Groq.

## Team

**Esha Shabbir** and **Abeera Amir**

Libraries, data, models and pictures are listed in [CREDITS.md](CREDITS.md).

---

<p align="center">Planova was made for the <a href="https://slayy-hacks.devpost.com/">SLAY HACKS 2026</a> hackathon.</p>
