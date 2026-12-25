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

<p align="center">
  <a href="#the-problem"><img src="docs/images/nav/problem.svg" alt="Problem" height="28"></a>
  <a href="#the-solution"><img src="docs/images/nav/solution.svg" alt="Solution" height="28"></a>
  <a href="#from-empty-plot-to-tested-home"><img src="docs/images/nav/screenshots.svg" alt="Screenshots" height="28"></a>
  <a href="#how-it-works"><img src="docs/images/nav/how-it-works.svg" alt="How it works" height="28"></a>
  <a href="#what-you-can-do"><img src="docs/images/nav/features.svg" alt="Features" height="28"></a>
  <br>
  <a href="#how-planova-uses-ai"><img src="docs/images/nav/ai.svg" alt="AI" height="28"></a>
  <a href="#ai-suggests-geometry-proves"><img src="docs/images/nav/family-tests.svg" alt="Family tests" height="28"></a>
  <a href="#architecture"><img src="docs/images/nav/architecture.svg" alt="Architecture" height="28"></a>
  <a href="#technical-details"><img src="docs/images/nav/technical-details.svg" alt="Technical details" height="28"></a>
  <a href="#run-it"><img src="docs/images/nav/run-it.svg" alt="Run it" height="28"></a>
</p>

## Overview

Planova is a web app that helps a family plan a house on a real city plot. You choose the plot on a map and describe your family by voice, chat or form. Planova draws a floor plan, builds it in 3D so you can walk through it, tests it for your own family, and offers only fixes that it has already tested.

| Topic | At a glance |
|---|---|
| **Problem** | Families find the mistakes in a house after it is built, when they are hardest to fix |
| **Who it is for** | Families planning a home on a city plot, before construction starts |
| **What the AI does** | Understands the family, asks the next useful question, and turns everyday requests into changes to the plan |
| **What the AI never does** | Measure, draw or approve anything. Ordinary geometry code does that |
| **Status** | Working prototype. It runs on your computer, even without any keys |

## The problem

**Many families approve the biggest purchase of their lives from a drawing they can't fully read.** A floor plan shows walls and sizes, but it hides daily life. It doesn't show that the only way to the guest washroom goes through a bedroom, that a window next door looks straight at your bed, or that the porch is slightly too short for your car. It also stops at the boundary wall, although the houses next door decide how much sun and privacy you get.

So the truth comes too late. On paper, moving a wall takes a minute. After the concrete is poured, it means breaking the house you just paid for.

## The solution

**Planova puts your house to the test before a single brick is laid.** Choose a real plot, and the street, the sun and the houses next door shape your home from the very first step. Describe your family in your own words. AI understands what you need, geometry code draws the floor plan, and you walk through your future home in 3D.

Then comes what a drawing can never give you: **proof.** Planova follows your guest to the washroom, looks in from your neighbour's window and measures your porch for your car. If something is wrong, it shows you exactly where. It never guesses at a fix either. Every fix is tested on a copy of your house first, and you see it only if it solves the problem without making another test worse.

You find the mistakes while they are still lines on a screen, not walls you have already paid for.

**Right now, Planova is built for Pakistan, starting with Islamabad.** It is shaped by how families build here: city plots with neighbours close by, and a separate lounge for welcoming guests. Islamabad's buildings, streets and open plots are already in the app, ready to explore.

**The next city starts with a query.** The map already covers the world, and its street data is open. A city's buildings, streets and land use can be collected with a query on Overpass Turbo, then enriched with sources such as Google Open Buildings, Microsoft building footprints and ESA WorldCover where they cover the area. Add that data, and Planova can work there as fully as it does in Islamabad.

## From empty plot to tested home

![The Planova landing page: a house at dusk under the name Planova, with a button that says Start with your plot](docs/images/landing.jpg)

**It starts here.** No account needed. These are real screens from the app, in the order you meet them.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/plot.jpg" alt="Satellite map with open plots in green and facts about the chosen plot"><br><b>1. Your plot.</b> Its size, direction, sunlight and the houses next door.</td>
    <td width="50%" valign="top"><img src="docs/images/family.jpg" alt="Chat asking who will live in the house, beside a list of what is known so far"><br><b>2. Your family.</b> Talk as you would to a friend. Defaults are marked as assumed.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/floor-plan.jpg" alt="Floor plan with sizes, beside three suggested layouts"><br><b>3. Your floor plan.</b> Layouts made for your plot, best fit first.</td>
    <td width="50%" valign="top"><img src="docs/images/house-3d.jpg" alt="The same house in 3D on satellite ground, with its test results"><br><b>4. Your house in 3D.</b> On its real plot, among the buildings around it.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/test-problem.jpg" alt="Red sight lines from a neighbour's window into the main bedroom"><br><b>5. A problem.</b> A neighbour can see 42% of the main bedroom.</td>
    <td width="50%" valign="top"><img src="docs/images/test-fixed.jpg" alt="The same bedroom with a privacy screen and green lines marked Fixed"><br><b>6. Fixed.</b> A privacy screen breaks the view, and every test ran again.</td>
  </tr>
</table>

## How it works

A good-looking plan can still be a bad house to live in. So Planova doesn't stop at the drawing: it checks whether the house works for the people who will live in it.

You stay in charge at two points. Nothing is built in 3D until you approve the floor plan, and no fix is applied until you choose it. If you don't like a plan, say so in your own words and watch it change. If a test fails, apply a fix and all the tests run again.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/user-flow-dark.png">
  <img src="docs/images/user-flow-light.png" alt="User flow: pick a plot, describe your family by voice, chat or form, see plans, approve one or ask for a change, walk in 3D, run the tests, apply a fix and test again until all is clear">
</picture>

## What you can do

| Feature | What it gives you |
|---|---|
| **Start from real land** | Search for any place. Choose a plot of 25 × 45, 35 × 65 or 50 × 90 ft, enter your own size, or import a society's official plot layout |
| **Know the plot first** | See whether the land is open, which way it faces, how many bedrooms fit, and how much sun the neighbours leave |
| **Speak, type or tap** | Voice, chat and a form all fill in the same family details |
| **Compare layouts** | Planova tries up to 17 layout ideas and ranks them by the rooms you asked for, garden, winter sun and room sizes. Houses can have up to 4 floors |
| **Change it by asking** | Ask for a bigger kitchen or another washroom. Every change is checked, and you can undo it |
| **Live in it before it exists** | Walk inside, follow a person, watch a day at home, change the time of day, or try 6 styles |
| **Look closer** | See the sun map, measure between two points, or stand at your neighbour's window and look back at your house |
| **Show your family** | Watch the house being built, record a tour video or save a photo |

## How Planova uses AI

Families don't think in wall lengths. They say "my grandfather can't climb stairs" or "the porch is too short for our car". The AI turns that into something the geometry code can work with.

| Job | Model | Reached through |
|---|---|---|
| Conversation and plan changes | Claude Sonnet 5.5, then Gemini Flash-Lite, then gpt-oss-120b on Groq | Vercel AI SDK |
| Speech to text | Deepgram Nova-3, live in English | WebSocket from the browser |

**What happens when you say "make the kitchen bigger"**

1. The browser sends your message with the current plan, your family's details and the neighbouring houses.
2. The model picks one of its six tools. Its answer must match a strict schema, or it is refused.
3. The geometry code looks for a way to make the change, moving the walls behind if it has to.
4. If the new plan is sound, it is drawn at once and the family tests run again. If not, the AI gets the reason and can try another way.
5. Only then does the AI reply. Anything it wrote before the result is thrown away, so it can't say "done" too early.

| Tool | What the AI can do with it |
|---|---|
| `updateBrief` | Save what you said about your family and house |
| `readyToDraw` | Show the button that draws the floor plan |
| `growRoom` | Make a room bigger towards one side, as far as it fits |
| `addRoomNear` | Add a room as close as possible to where you want it |
| `editHouse` | Resize, split or change rooms, move doors and windows, add screens |
| `explainTest` | Read a measured test result and explain it in simple words |

The AI has no other way to change the house. It is also told not to ask for personal details such as income, phone numbers or ID numbers, and never to state a size, cost or building rule as fact.

## AI suggests. Geometry proves.

Ordinary geometry code builds every layout, checks every change and runs every test. The same house, neighbours and family always give the same result.

| Family test | What is measured | It is a problem when |
|---|---|---|
| **Your guest** | The shortest walk from the guest lounge to a washroom | Every route goes through a private room, or there is no route |
| **Your neighbour** | Sight lines from the neighbours' estimated windows into each bedroom | More than 20% of a bedroom is visible from one window |
| **Your car** | The porch against typical car sizes, with 0.6 m to open the driver's door | The car doesn't fit |

A fix is offered only if it solves the problem and makes no other test worse. Each one is tried on a copy of the house first, and shown with its trade-off.

These limits are our own design choices, not building regulations.

## Architecture

One set of rules runs everywhere. The browser and the server share the same core, so a change the AI suggests meets the same checks as a change you make yourself.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img src="docs/images/architecture-light.png" alt="Architecture: the browser and the server share one core of layouts, geometry, tests and fixes. The server connects to Deepgram, Claude, Gemini, Groq, OpenStreetMap and the Islamabad data. Live voice and maps go straight from the browser to their services">
</picture>

- **Core** is plain TypeScript with no AI, network or screen code, so its rules can be tested on their own.
- **Browser** holds the design. It creates the layouts, runs the tests and draws the map, floor plan and 3D house.
- **Server** keeps the secret keys. It handles the AI chat, neighbour buildings, nearby roads and voice tokens. There is no database and no sign-in.
- **Voice** goes straight from the browser to Deepgram, using a token the server requests that expires after 30 seconds.
- **Islamabad data** covers the Islamabad Capital Territory: buildings, roads, land use and open plots, prepared from open map data. The browser reads these files too. Elsewhere, buildings come live from OpenStreetMap.

| Part | Built with |
|---|---|
| App | Next.js, React, TypeScript, Tailwind CSS, Zustand, Zod |
| Map | MapLibre GL JS, Esri or Google satellite pictures, OpenStreetMap, Photon and Nominatim search |
| 3D | three.js, React Three Fiber, drei, SunCalc |
| AI and voice | Vercel AI SDK, Claude Sonnet, Gemini Flash-Lite, gpt-oss-120b on Groq, Deepgram Nova-3 |

## Technical details

**One model of the house.** The floor plan, the 3D house, the AI and the tests all read the same data, checked by Zod. What you see in 3D is what was tested.

| Part | How it works |
|---|---|
| **Layouts** | Rooms are sorted into columns or rows around a hall, courtyard or open plan. Every room type has a minimum size. If everything doesn't fit, Planova tries a second and then a third floor when you haven't chosen the number of floors, then leaves out the least important rooms |
| **Changes** | There are 8 kinds of change, up to 5 at a time, and either all of them apply or none do. Rooms must stay inside the plot, not overlap, keep their minimum size and stay reachable on foot |
| **Guest test** | A shortest-path search from door to door, first without entering any private room |
| **Neighbour test** | Lines of sight from each estimated neighbour window, through each bedroom window, to 36 points in the room. The boundary wall, other houses, the rest of your house and privacy screens can block them |
| **Fixes** | Each idea is applied to a copy of the house and all the tests run again. Up to two that pass are shown, those with the fewest changes first |
| **Sun map** | The sun's position over your plot is calculated for every half hour of the day. Rays from each half-metre patch of floor show where walls and neighbours block it |
| **Walking in 3D** | You can't walk through walls, and stairs work. Furniture is placed by rules that keep doors and windows clear |
| **Neighbours** | Up to 40 real buildings within 45 m, from the Islamabad data or OpenStreetMap |
| **Protection** | Every request is checked and size-limited, visitors have hourly limits, and secret keys never reach the browser |
| **Quality** | 373 automated tests, strict TypeScript, and the same checks on every pull request |

### It keeps working when something fails

| If this fails | Planova does this |
|---|---|
| An AI provider | Tries Claude, then Gemini, then Groq, moving on after 8 seconds without an answer |
| All AI providers | Opens the form, which fills in the same details |
| Voice | Lets you type |
| Satellite pictures | Shows a street map |
| Live neighbour data | Uses typical houses, and says so |
| 3D on an older device | Keeps the floor plan and the tests |

### Islamabad, mapped in detail

| Plot size | Open places found |
|---|---|
| 25 × 45 ft | 32,174 |
| 35 × 65 ft | 19,073 |
| 50 × 90 ft | 10,520 |

Each size was counted on its own over the same land, so the numbers can't be added together. The data comes from OpenStreetMap, Microsoft, Google Open Buildings and ESA WorldCover.

### Project folders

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

Open http://localhost:3000 and try the whole journey:

1. Press **Start with your plot**, choose an open plot and press **Use this plot**.
2. Say or type who will live there, or press **Use a form instead**.
3. Press **Draw my floor plan** and pick a layout.
4. Press **Approve and build in 3D**, then look at the family tests.
5. If a test fails, apply a fix and see the result change.

### Keys

Every key in `.env.local` is optional:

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

| Name | Built |
|---|---|
| **Esha Shabbir** | Layout engine and geometry, 3D house and walkthrough, Islamabad map data |
| **Abeera Amir** | Landing page and studio, AI chat and voice, family tests and fixes |
| **Together** | Map, floor plan and server |

Libraries, data, models and pictures are listed in [CREDITS.md](CREDITS.md).

---

<p align="center">Planova was made for the <a href="https://slayy-hacks.devpost.com/">SLAY HACKS 2026</a> hackathon.</p>
