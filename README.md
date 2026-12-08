# GitDex

Your GitHub history, read as a Pokémon trainer card — six stats, a level out of
99, and the three Pokémon your commits say you'd actually be handed.

Picks come from thirty of Ash's Pokémon. Every one is an archetype with a
condition attached, scored against your profile; nothing is random, and the same
username always produces the same team.

## Running it

```bash
npm install
npm run dev
```

Before starting the app, copy `.env.example` to `.env.local` and set
`GITHUB_TOKEN` to a GitHub token:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local` instead.

The GitHub GraphQL API refuses anonymous requests, so a token is required. A
classic PAT with **no scopes at all** is enough — it only ever reads public data.

Without a token you can still open **`/demo`**, which renders a finished card
from a frozen contribution history.

| Route | What it is |
| --- | --- |
| `/` | Landing page and username search |
| `/[username]` | The live trainer card |
| `/demo` | A finished card, no token needed |
| `/how-it-works` | The scoring model and the full roster |

## How the scoring works

Nine numbers come out of the API. Each is squashed onto 1–99 with
`log(value + 1) / log(ceiling + 1)`, because these distributions are brutally
long-tailed — the gap between 0 and 50 stars is a difference in kind, the gap
between 40,000 and 40,050 is noise. Ceilings live in `lib/scoring.ts` and are
calibrated so a well-known maintainer lands near the top without pinning
everyone else to the floor.

Six trainer stats are weighted mixes of those nine:

| Stat | Reads |
| --- | --- |
| HP | Lifetime contributions, weighted by account age |
| ATTACK | Commits this year |
| DEFENSE | Issues, plus how many repos you keep standing |
| SP. ATK | Stars earned and top-repo reach |
| SP. DEF | Code reviews and pull requests |
| SPEED | Active days and commit density |

Then three slots are filled in order — **ace** (strongest single signal),
**backbone** (career shape), **wildcard** (the strangest thing in the data) —
taking the highest-scoring eligible Pokémon each time, without repeats.

### Why fits can exceed 1.0

`up()` in `lib/roster.ts` keeps climbing past its ceiling, to a hard cap of 1.25.
Without that, every profile clearing a bar scored exactly `1.0`, half the roster
tied, and the pick fell through to array order. Clearing a bar by a mile should
beat clearing it by an inch.

## Layout

```
app/              routes
components/       TrainerView, MonCard, chrome
lib/
  github.ts       GraphQL client — the only thing that touches the network
  scoring.ts      normalisation, the six stats, level, type, blurb
  roster.ts       the thirty Pokémon and their match conditions
  team.ts         slot filling, gym badges
  assemble.ts     pure: raw facts -> finished card
  demo.ts         frozen history behind /demo
scripts/selftest.ts
```

## Tests

```bash
npm run selftest
```

Runs the whole pipeline against five fixed profiles — a kernel maintainer, a
review-heavy maintainer, an eight-month-old account, a one-hit-wonder and a
weekend hobbyist — with no network. It asserts every score stays in range, that
the five get five different teams, and that the same profile is scored
identically twice.

## What it can't see

Private contributions, work that never touches GitHub, and activity inside
organisations that hide it. A low score describes a public profile, not a person.

## Legal

Pokémon names and artwork are the property of Nintendo / Game Freak / The
Pokémon Company. This is an unofficial fan project, not affiliated with or
endorsed by them. Sprite art is loaded from
[PokeAPI/sprites](https://github.com/PokeAPI/sprites). If this ever grows beyond
a personal project, swap in original creature art — the thirty archetypes work
just as well with your own designs.
