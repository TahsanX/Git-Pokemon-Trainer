import type { Metric, PokeType, RawProfile, Rank, Stats, YearRow } from "./types";

/* ------------------------------------------------------------------ *
 * Normalisation
 *
 * Every raw GitHub number is squashed onto 1..99 on a log scale, because
 * these distributions are extremely long-tailed: the gap between 0 and 50
 * stars matters far more than the gap between 40,000 and 40,050.
 *
 * `ceiling` is the value that earns roughly 99. It is a calibration
 * constant, not a cap — go past it and you simply stay at 99.
 * ------------------------------------------------------------------ */

const lg = (x: number) => Math.log10(Math.max(0, x) + 1);

export function normalise(value: number, ceiling: number): number {
  const ratio = lg(value) / lg(ceiling);
  return Math.max(1, Math.min(99, Math.round(99 * ratio)));
}

const CEILINGS = {
  commits: 3_000,
  starsEarned: 50_000,
  topRepoStars: 20_000,
  prs: 400,
  reviews: 400,
  issues: 300,
  followers: 5_000,
  languages: 12,
  contributions: 20_000,
  repos: 60,
  activeDays: 320,
  age: 14,
} as const;

export function buildMetrics(p: RawProfile): Metric[] {
  return [
    { key: "commits", label: "Commits this year", value: p.commitsThisYear, unit: "commits", score: normalise(p.commitsThisYear, CEILINGS.commits) },
    { key: "stars", label: "Stars earned", value: p.starsEarned, unit: "stars", score: normalise(p.starsEarned, CEILINGS.starsEarned) },
    { key: "reach", label: "Top repo reach", value: p.topRepoStars, unit: "stars", score: normalise(p.topRepoStars, CEILINGS.topRepoStars) },
    { key: "prs", label: "Pull requests", value: p.lifetimePRs, unit: "PRs", score: normalise(p.lifetimePRs, CEILINGS.prs) },
    { key: "followers", label: "Followers", value: p.followers, unit: "followers", score: normalise(p.followers, CEILINGS.followers) },
    { key: "languages", label: "Languages", value: p.languageCount, unit: "languages", score: normalise(p.languageCount, CEILINGS.languages) },
    { key: "issues", label: "Issues", value: p.lifetimeIssues, unit: "issues", score: normalise(p.lifetimeIssues, CEILINGS.issues) },
    { key: "reviews", label: "Code reviews", value: p.lifetimeReviews, unit: "reviews", score: normalise(p.lifetimeReviews, CEILINGS.reviews) },
    { key: "contributions", label: "Lifetime contributions", value: p.lifetimeContributions, unit: "contributions", score: normalise(p.lifetimeContributions, CEILINGS.contributions) },
  ];
}

const mix = (...parts: [number, number][]) =>
  Math.max(1, Math.min(99, Math.round(parts.reduce((n, [w, v]) => n + w * v, 0))));

export function buildStats(p: RawProfile): Stats {
  const m = Object.fromEntries(buildMetrics(p).map((x) => [x.key, x.score])) as Record<string, number>;
  const age = normalise(p.accountAgeYears, CEILINGS.age);
  const repos = normalise(p.publicRepos, CEILINGS.repos);
  const activeDays = normalise(p.activeDaysThisYear, CEILINGS.activeDays);

  return {
    // Endurance: how much has been put in, over how long.
    hp: mix([0.6, m.contributions], [0.4, age]),
    // Raw output.
    atk: mix([0.7, m.commits], [0.3, m.contributions]),
    // Maintenance work: triage, bug reports, keeping things standing.
    def: mix([0.6, m.issues], [0.4, repos]),
    // Reach: what the work did once it left your machine.
    spa: mix([0.55, m.stars], [0.45, m.reach]),
    // Protecting other people's work.
    spd: mix([0.6, m.reviews], [0.4, m.prs]),
    // Tempo.
    spe: mix([0.6, activeDays], [0.4, m.commits]),
  };
}

export function trainerLevel(s: Stats, p: RawProfile): number {
  const base =
    0.14 * s.hp + 0.2 * s.atk + 0.1 * s.def + 0.26 * s.spa + 0.1 * s.spd + 0.2 * s.spe;
  // A small following bonus — reputation that the six stats under-count.
  const fame = normalise(p.followers, CEILINGS.followers) / 99;
  return Math.max(1, Math.min(99, Math.round(base + fame * 6)));
}

export function rankFor(level: number): Rank {
  if (level >= 88) return "CHAMPION";
  if (level >= 74) return "ELITE FOUR";
  if (level >= 58) return "GYM LEADER";
  if (level >= 38) return "TRAINER";
  return "ROOKIE";
}

const LANGUAGE_TYPES: Record<string, PokeType> = {
  C: "rock", "C++": "rock", Assembly: "rock", Zig: "rock",
  Rust: "steel", Go: "water", Python: "grass", Ruby: "fire",
  JavaScript: "electric", TypeScript: "electric", CoffeeScript: "electric",
  Java: "ground", Kotlin: "psychic", Scala: "psychic", Clojure: "psychic",
  Swift: "flying", "Objective-C": "flying", Dart: "flying",
  PHP: "poison", Perl: "poison", Lua: "bug",
  Shell: "dark", PowerShell: "dark", Dockerfile: "dark", Nix: "dark",
  HTML: "fairy", CSS: "fairy", SCSS: "fairy", Vue: "fairy", Svelte: "fairy",
  Haskell: "dragon", OCaml: "dragon", Elixir: "dragon", Erlang: "dragon",
  "Jupyter Notebook": "ice", R: "ice", Julia: "ice", MATLAB: "ice",
  "C#": "fighting", "F#": "fighting",
};

export function typeFor(p: RawProfile): PokeType {
  return (p.topLanguage && LANGUAGE_TYPES[p.topLanguage]) || "normal";
}

/** A one-paragraph read on the shape of the profile, not a score recap. */
export function blurbFor(p: RawProfile, s: Stats): string {
  const solo = s.spd < 30;
  const loud = s.spa >= 80;
  const steady = s.hp >= 75;
  const fast = s.spe >= 80;
  const fresh = p.accountAgeYears < 2;

  const parts: string[] = [];

  if (loud && solo) parts.push("Enormous reach, built almost entirely alone");
  else if (loud) parts.push("Work that travels much further than the commit count suggests");
  else if (s.atk >= 75) parts.push("Heads-down output, day after day");
  else if (s.spd >= 60) parts.push("Spends real time inside other people's pull requests");
  else if (fresh) parts.push("Early days, and the slope is pointing up");
  else parts.push("A quiet, consistent presence");

  if (steady && fast) parts.push("and the stamina to keep the tempo up all year");
  else if (steady) parts.push(`with ${Math.floor(p.accountAgeYears)} years already on the clock`);
  else if (fast) parts.push(`active ${p.activeDaysThisYear} days this year`);

  if (s.def < 25 && s.spd < 25) parts.push("— just don't expect a code review back");
  else if (s.def >= 70) parts.push("— and the one who actually files the bugs");

  return parts.join(" ").replace(/ —/, " —");
}

export function bestSeasons(years: YearRow[], count = 4): YearRow[] {
  return [...years].sort((a, b) => b.total - a.total).slice(0, count);
}
