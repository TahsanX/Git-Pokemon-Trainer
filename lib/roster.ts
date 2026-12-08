import type { PokeType, RawProfile, Stats, TeamSlot } from "./types";
import { buildMetrics } from "./scoring";

export type Ctx = {
  p: RawProfile;
  s: Stats;
  /** metric key -> 0..99 score */
  m: Record<string, number>;
};

export type RosterEntry = {
  dex: number;
  name: string;
  types: PokeType[];
  slots: TeamSlot[];
  /** 0 = ineligible, 1 = perfect match. */
  fit: (c: Ctx) => number;
  reason: (c: Ctx) => string;
  statline: (c: Ctx) => { label: string; value: number }[];
};

export function makeCtx(p: RawProfile, s: Stats): Ctx {
  const m = Object.fromEntries(buildMetrics(p).map((x) => [x.key, x.score]));
  return { p, s, m };
}

/* ---------------------------- helpers ---------------------------- */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Rises from 0 at `lo` to 1 at `hi`, and then keeps creeping up to a hard cap
 * of 1.25. The overflow matters: without it, every profile that clears the bar
 * scores exactly 1.0, half the roster ties, and the pick falls through to
 * whatever order the array happens to be in. Clearing a bar by a mile should
 * beat clearing it by an inch.
 */
const up = (v: number, lo: number, hi: number) => {
  const t = (v - lo) / (hi - lo || 1);
  if (t <= 0) return 0;
  if (t <= 1) return t;
  return 1 + Math.min(0.25, Math.log10(t) * 0.25);
};

/** The mirror of `up` — falls to 0 at `hi`, with the same overflow below `lo`. */
const down = (v: number, lo: number, hi: number) => up(-v, -hi, -lo);

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000 ? `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`
  : `${n}`;

const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;

/** Mean and spread of the six stats — used by the "balanced" archetypes. */
function shape(s: Stats) {
  const v = [s.hp, s.atk, s.def, s.spa, s.spd, s.spe];
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const spread = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  return { mean, spread, min: Math.min(...v), max: Math.max(...v) };
}

/** How lopsided a career is towards its early years (>1 = front-loaded). */
function careerTilt(p: RawProfile) {
  const ys = p.years.filter((y) => y.total > 0);
  if (ys.length < 4) return 1;
  const cut = Math.floor(ys.length / 3) || 1;
  const early = ys.slice(0, cut);
  const late = ys.slice(-cut);
  const avg = (a: typeof ys) => a.reduce((n, y) => n + y.total, 0) / (a.length || 1);
  return (avg(early) + 1) / (avg(late) + 1);
}

/** Year-over-year volatility, 0 = metronome, 1 = all over the place. */
function volatility(p: RawProfile) {
  const ys = p.years.filter((y) => y.total > 0).map((y) => y.total);
  if (ys.length < 3) return 0;
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
  if (mean === 0) return 0;
  const sd = Math.sqrt(ys.reduce((a, b) => a + (b - mean) ** 2, 0) / ys.length);
  return clamp01(sd / mean);
}

/** Share of all earned stars sitting on the single biggest repo. */
const topRepoShare = (p: RawProfile) =>
  p.starsEarned > 0 ? p.topRepoStars / p.starsEarned : 0;

const peakIsRecent = (p: RawProfile) => {
  const ys = p.years.filter((y) => y.total > 0);
  if (ys.length < 3) return false;
  const best = ys.reduce((a, b) => (b.total > a.total ? b : a));
  return best.year >= ys[ys.length - 1].year - 2;
};

/* ----------------------------- roster ----------------------------- *
 * Thirty of Ash's Pokémon. Each one is an archetype with a condition,
 * not a skin — the `fit` function is what the product actually is.
 * ------------------------------------------------------------------ */

export const ROSTER: RosterEntry[] = [
  {
    dex: 25, name: "Pikachu", types: ["electric"], slots: ["ace", "backbone"],
    // The floor. Something always matches, and for a balanced mid-level
    // profile this is genuinely the right answer.
    fit: ({ s }) => 0.3 + 0.15 * down(shape(s).spread, 10, 34),
    reason: ({ s }) =>
      `Nothing extreme in either direction — ${Math.round(shape(s).mean)} across the board. The one that shows up for every single battle anyway.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 6, name: "Charizard", types: ["fire", "flying"], slots: ["ace"],
    fit: ({ s }) => up(s.spa, 55, 95) * (0.45 + 0.55 * down(s.spd, 10, 55)),
    reason: ({ p }) =>
      `${plural(p.topRepoStars, "star")} on ${p.topRepoName ? `“${p.topRepoName}”` : "one repo"}. Overwhelming firepower that answers to nobody — and occasionally ignores its own trainer.`,
    statline: ({ s }) => [{ label: "SPA", value: s.spa }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 1, name: "Bulbasaur", types: ["grass", "poison"], slots: ["backbone"],
    fit: ({ s }) => up(s.def, 40, 85) * up(s.spd, 35, 80),
    reason: ({ p }) =>
      `${plural(p.lifetimeIssues, "issue")} and ${plural(p.lifetimeReviews, "review")}. The one that steps between two arguing Pokémon and settles it.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "SPD", value: s.spd }],
  },
  {
    dex: 7, name: "Squirtle", types: ["water"], slots: ["backbone"],
    fit: ({ p, m }) => up(m.prs, 45, 85) * up(p.publicRepos, 6, 40) * 0.95,
    reason: ({ p }) =>
      `${plural(p.lifetimePRs, "pull request")} across ${plural(p.publicRepos, "repo")}. Leads a squad, and everyone else falls in behind.`,
    statline: ({ s }) => [{ label: "SPD", value: s.spd }, { label: "DEF", value: s.def }],
  },
  {
    dex: 12, name: "Butterfree", types: ["bug", "flying"], slots: ["wildcard", "backbone"],
    fit: ({ p }) => up(careerTilt(p), 1.6, 4) * up(p.accountAgeYears, 4, 9),
    reason: ({ p }) => {
      const best = [...p.years].sort((a, b) => b.total - a.total)[0];
      return `Your best year was ${best?.year ?? "years ago"} and the graph has been falling since. It grew up here, then flew off.`;
    },
    statline: ({ s }) => [{ label: "HP", value: s.hp }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 18, name: "Pidgeot", types: ["normal", "flying"], slots: ["backbone"],
    fit: ({ p }) => down(volatility(p), 0.18, 0.55) * up(p.accountAgeYears, 4, 10),
    reason: ({ p }) =>
      `${Math.floor(p.accountAgeYears)} years, and barely a wobble between them. Not the flashiest — the one that is always there when you call it.`,
    statline: ({ s }) => [{ label: "HP", value: s.hp }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 57, name: "Primeape", types: ["fighting"], slots: ["wildcard"],
    fit: ({ p }) => up(volatility(p), 0.45, 0.95) * up(p.commitsThisYear, 80, 900),
    reason: ({ p }) =>
      `Your year-to-year output swings wildly — nothing, nothing, then ${plural(Math.max(...p.years.map((y) => y.total), 0), "contribution")}. Pure temper, aimed at a keyboard.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 99, name: "Kingler", types: ["water"], slots: ["ace", "wildcard"],
    fit: ({ p, m }) => up(topRepoShare(p), 0.72, 0.97) * up(m.reach, 45, 90) * down(m.commits, 50, 95),
    reason: ({ p }) =>
      `${Math.round(topRepoShare(p) * 100)}% of your stars sit on one repo. One enormous claw, and it only needs to land once.`,
    statline: ({ s }) => [{ label: "SPA", value: s.spa }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 128, name: "Tauros", types: ["normal"], slots: ["wildcard"],
    fit: ({ p }) =>
      up(p.publicRepos, 28, 90) * down(p.starsEarned / Math.max(p.publicRepos, 1), 12, 120),
    reason: ({ p }) =>
      `${plural(p.publicRepos, "public repo")}, averaging ${Math.round(p.starsEarned / Math.max(p.publicRepos, 1))} stars each. A whole herd of them, and they all look the same.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "DEF", value: s.def }],
  },
  {
    dex: 143, name: "Snorlax", types: ["normal"], slots: ["backbone"],
    fit: ({ s, p }) => up(s.hp, 55, 95) * up(p.accountAgeYears, 5, 12),
    reason: ({ p }) =>
      `${plural(p.lifetimeContributions, "contribution")} over ${Math.floor(p.accountAgeYears)} years. Immovable, inexhaustible, and completely unbothered by what anyone else is doing.`,
    statline: ({ s }) => [{ label: "HP", value: s.hp }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 131, name: "Lapras", types: ["water", "ice"], slots: ["backbone", "ace"],
    fit: ({ s, m }) => up(s.spd, 45, 90) * up(m.reviews, 40, 90),
    reason: ({ p }) =>
      `${plural(p.lifetimeReviews, "code review")}. You carry other people across the water, and you never make a thing of it.`,
    statline: ({ s }) => [{ label: "SPD", value: s.spd }, { label: "HP", value: s.hp }],
  },
  {
    dex: 149, name: "Dragonite", types: ["dragon", "flying"], slots: ["ace"],
    fit: ({ s, p }) => up(shape(s).mean, 70, 92) * (peakIsRecent(p) ? 1 : 0.35),
    reason: ({ p }) => {
      const best = [...p.years].sort((a, b) => b.total - a.total)[0];
      return `${best?.year ?? "This year"} was your biggest year yet — ${plural(best?.total ?? 0, "contribution")}. Late evolution, and it arrived enormous.`;
    },
    statline: ({ s }) => [{ label: "SPA", value: s.spa }, { label: "HP", value: s.hp }],
  },
  {
    dex: 153, name: "Bayleef", types: ["grass"], slots: ["backbone"],
    fit: ({ s }) => up(s.def, 35, 75) * up(s.spd, 30, 70) * down(s.spa, 45, 90),
    reason: ({ p }) =>
      `${plural(p.lifetimeIssues, "issue")}, ${plural(p.lifetimeReviews, "review")}, and not much noise about any of it. Loyal to a fault, slightly too enthusiastic.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "HP", value: s.hp }],
  },
  {
    dex: 155, name: "Cyndaquil", types: ["fire"], slots: ["backbone"],
    fit: ({ p, s }) => down(p.accountAgeYears, 1, 3.5) * up(s.atk, 30, 80),
    reason: ({ p }) =>
      `${Math.round(p.accountAgeYears * 12)} months in and already ${plural(p.contributionsThisYear, "contribution")} this year. Shy until it isn't.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 158, name: "Totodile", types: ["water"], slots: ["wildcard"],
    fit: ({ s }) => up(s.spe, 65, 95) * down(s.def, 20, 60) * 0.9,
    reason: ({ p }) =>
      `Active ${plural(p.activeDaysThisYear, "day")} this year and almost no issue work. Boundless energy, zero impulse control.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 164, name: "Noctowl", types: ["normal", "flying"], slots: ["wildcard"],
    fit: ({ p }) => up(p.weekendRatio, 0.3, 0.52) * up(p.contributionsThisYear, 60, 600),
    reason: ({ p }) =>
      `${Math.round(p.weekendRatio * 100)}% of your contributions land on a Saturday or Sunday. You work when the lights are off.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "SPD", value: s.spd }],
  },
  {
    dex: 214, name: "Heracross", types: ["bug", "fighting"], slots: ["ace", "backbone"],
    fit: ({ p, m }) => down(p.languageCount, 2, 6) * up(m.contributions, 55, 95),
    reason: ({ p }) =>
      `${plural(p.languageCount, "language")}, ${plural(p.lifetimeContributions, "contribution")}. One subject, studied to the bottom. No interest in breadth.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "HP", value: s.hp }],
  },
  {
    dex: 254, name: "Sceptile", types: ["grass"], slots: ["ace"],
    fit: ({ s }) => up(s.atk, 60, 92) * up(s.spe, 60, 92) * down(s.def, 25, 65),
    reason: ({ p }) =>
      `${plural(p.commitsThisYear, "commit")} this year, ${plural(p.lifetimeIssues, "issue")} filed. Ships first, cleans up later, and is gone before you look up.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 277, name: "Swellow", types: ["normal", "flying"], slots: ["wildcard"],
    fit: ({ m }) => up(m.prs, 55, 92) * down(m.commits, 45, 90),
    reason: ({ p }) =>
      `${plural(p.lifetimePRs, "pull request")} against ${plural(p.commitsThisYear, "commit")} of your own. You fly in, land the fix, and leave.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "SPD", value: s.spd }],
  },
  {
    dex: 324, name: "Torkoal", types: ["fire"], slots: ["backbone", "wildcard"],
    fit: ({ p, m }) =>
      up(p.accountAgeYears, 7, 14) * up(m.reach, 45, 90) * down(p.commitsThisYear, 200, 900),
    reason: ({ p }) =>
      `${p.topRepoName ? `“${p.topRepoName}”` : "Your biggest repo"} still pulls ${plural(p.topRepoStars, "star")} while you have slowed to ${plural(p.commitsThisYear, "commit")} this year. Old, slow, and load-bearing.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "HP", value: s.hp }],
  },
  {
    dex: 389, name: "Torterra", types: ["grass", "ground"], slots: ["ace", "backbone"],
    fit: ({ s }) => up(s.def, 60, 93) * up(s.hp, 45, 88),
    reason: ({ p }) =>
      `${plural(p.lifetimeIssues, "issue")} across ${plural(p.publicRepos, "repo")}. Other people build their projects on your back, and you let them.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "HP", value: s.hp }],
  },
  {
    dex: 392, name: "Infernape", types: ["fire", "fighting"], slots: ["ace"],
    fit: ({ m, s }) => up(m.commits, 78, 99) * up(s.spe, 50, 92),
    reason: ({ p }) =>
      `${plural(p.commitsThisYear, "commit")} this year across ${plural(p.activeDaysThisYear, "active day")}. Nothing held in reserve, ever.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 398, name: "Staraptor", types: ["normal", "flying"], slots: ["ace", "wildcard"],
    fit: ({ m }) => up(m.prs, 60, 95) * up(m.reviews, 35, 85),
    reason: ({ p }) =>
      `${plural(p.lifetimePRs, "pull request")} and ${plural(p.lifetimeReviews, "review")}, mostly in repos you don't own. First one into every fight that isn't yours.`,
    statline: ({ s }) => [{ label: "SPD", value: s.spd }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 418, name: "Buizel", types: ["water"], slots: ["wildcard"],
    fit: ({ p, s }) =>
      up(p.publicRepos, 12, 45) * down(p.accountAgeYears, 2, 6) * up(s.spe, 45, 90),
    reason: ({ p }) =>
      `${plural(p.publicRepos, "repo")} in ${Math.floor(p.accountAgeYears) || 1} years. Competitive, restless, starts a new thing the moment the last one gets boring.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 443, name: "Gible", types: ["dragon", "ground"], slots: ["wildcard", "backbone"],
    fit: ({ p }) => down(p.accountAgeYears, 0.5, 2) * up(p.contributionsThisYear, 20, 400),
    reason: ({ p }) =>
      `${Math.round(p.accountAgeYears * 12)} months old, ${plural(p.contributionsThisYear, "contribution")} already. Bites things it shouldn't. Will be terrifying in two years.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "HP", value: s.hp }],
  },
  {
    dex: 448, name: "Lucario", types: ["fighting", "steel"], slots: ["ace"],
    fit: ({ s }) => up(shape(s).mean, 58, 85) * down(shape(s).spread, 8, 26),
    reason: ({ s }) =>
      `Every stat between ${shape(s).min} and ${shape(s).max}. No weakness to aim at, which is its own kind of frightening.`,
    statline: ({ s }) => [{ label: "ATK", value: s.atk }, { label: "SPA", value: s.spa }],
  },
  {
    dex: 472, name: "Gliscor", types: ["ground", "flying"], slots: ["wildcard"],
    fit: ({ p, m, s }) => down(m.followers, 30, 70) * up(s.atk, 50, 88) * up(p.weekendRatio, 0.2, 0.42),
    reason: ({ p }) =>
      `${plural(p.lifetimeContributions, "contribution")} and only ${plural(p.followers, "follower")}. Does the work from the ceiling, in the dark, and nobody notices.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "SPE", value: s.spe }],
  },
  {
    dex: 553, name: "Krookodile", types: ["ground", "dark"], slots: ["ace", "wildcard"],
    fit: ({ m }) => up(m.issues, 55, 92) * up(m.reviews, 30, 80),
    reason: ({ p }) =>
      `${plural(p.lifetimeIssues, "issue")} filed or closed. You find the bug nobody else can see, and you are not gentle about it.`,
    statline: ({ s }) => [{ label: "DEF", value: s.def }, { label: "ATK", value: s.atk }],
  },
  {
    dex: 658, name: "Greninja", types: ["water", "dark"], slots: ["ace"],
    fit: ({ s }) => up(s.spe, 70, 96) * up(s.spa, 55, 92) * down(s.def, 25, 60),
    reason: ({ p }) =>
      `${plural(p.activeDaysThisYear, "active day")}, ${plural(p.starsEarned, "star")} earned, and almost no public footprint in between. Fast, quiet, lethal.`,
    statline: ({ s }) => [{ label: "SPE", value: s.spe }, { label: "SPA", value: s.spa }],
  },
  {
    dex: 94, name: "Gengar", types: ["ghost", "poison"], slots: ["wildcard"],
    fit: ({ s, p }) => down(s.spd, 8, 30) * down(p.lifetimePRs, 2, 18) * up(p.lifetimeContributions, 200, 3000),
    reason: ({ p }) =>
      `${plural(p.lifetimePRs, "PR")}. ${plural(p.lifetimeReviews, "review")}. You don't collaborate — you appear out of nowhere, land the hit, and vanish before the thread loads.`,
    statline: ({ s }) => [{ label: "SPD", value: s.spd }, { label: "DEF", value: s.def }],
  },
];
