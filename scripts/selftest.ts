/**
 * Runs the scoring pipeline against fixed profiles, with no network.
 *   npm run selftest
 *
 * The torvalds row is real data (pulled from a live contribution graph); the
 * rest are hand-built archetypes whose only job is to prove that different
 * shapes of career produce different teams.
 */
import { blurbFor, buildMetrics, buildStats, rankFor, trainerLevel, typeFor } from "../lib/scoring";
import { pickTeam, rankAll } from "../lib/team";
import type { RawProfile, YearRow } from "../lib/types";

const years = (rows: [number, number, number, number, number][]): YearRow[] =>
  rows.map(([year, commits, prs, reviews, issues]) => ({
    year, commits, prs, reviews, issues,
    total: commits + prs + reviews + issues,
  }));

function profile(over: Partial<RawProfile>): RawProfile {
  const base: RawProfile = {
    login: "x", name: "X", avatarUrl: "", bio: null,
    createdAt: "2015-01-01T00:00:00Z", accountAgeYears: 10,
    followers: 10, following: 10,
    publicRepos: 10, starsEarned: 10, topRepoStars: 5, topRepoName: "thing", forksEarned: 2,
    commitsThisYear: 100, contributionsThisYear: 120,
    lifetimeContributions: 1000, lifetimePRs: 20, lifetimeReviews: 10, lifetimeIssues: 15,
    activeDaysThisYear: 100, longestStreak: 20, weekendRatio: 0.2,
    languages: [], languageCount: 4, topLanguage: "TypeScript",
    years: years([[2020, 100, 5, 2, 3]]),
  };
  const merged = { ...base, ...over };
  merged.lifetimeContributions =
    over.lifetimeContributions ?? merged.years.reduce((n, y) => n + y.total, 0);
  merged.lifetimePRs = over.lifetimePRs ?? merged.years.reduce((n, y) => n + y.prs, 0);
  merged.lifetimeReviews = over.lifetimeReviews ?? merged.years.reduce((n, y) => n + y.reviews, 0);
  merged.lifetimeIssues = over.lifetimeIssues ?? merged.years.reduce((n, y) => n + y.issues, 0);
  return merged;
}

const FIXTURES: Record<string, RawProfile> = {
  // Real numbers.
  torvalds: profile({
    login: "torvalds", name: "Linus Torvalds", accountAgeYears: 15.3,
    followers: 334_407, publicRepos: 8,
    starsEarned: 270_131, topRepoStars: 257_748, topRepoName: "linux",
    commitsThisYear: 3_902, contributionsThisYear: 3_761,
    activeDaysThisYear: 358, longestStreak: 340, weekendRatio: 0.27,
    languageCount: 2, topLanguage: "C",
    years: years([
      [2011, 2085, 0, 0, 0], [2012, 2289, 0, 0, 0], [2013, 2046, 0, 0, 0],
      [2014, 2086, 0, 0, 0], [2015, 2009, 0, 0, 1], [2016, 2275, 0, 0, 0],
      [2017, 2314, 15, 0, 0], [2018, 2176, 17, 3, 1], [2019, 2382, 18, 1, 0],
      [2020, 2635, 20, 6, 0], [2021, 2415, 4, 6, 0], [2022, 2601, 6, 7, 3],
      [2023, 2506, 2, 1, 1], [2024, 2888, 3, 1, 0], [2025, 2922, 0, 0, 1],
      [2026, 3754, 2, 2, 3],
    ]),
    lifetimeContributions: 39_507,
  }),

  // A careful maintainer: reviews and triage, modest output of their own.
  maintainer: profile({
    login: "maintainer", name: "The Reviewer", accountAgeYears: 9,
    followers: 1_800, publicRepos: 22, starsEarned: 6_400, topRepoStars: 3_100,
    commitsThisYear: 420, activeDaysThisYear: 230, languageCount: 6,
    years: years([
      [2018, 300, 90, 180, 140], [2019, 340, 110, 220, 160],
      [2020, 380, 130, 260, 170], [2021, 410, 140, 300, 180],
      [2022, 400, 120, 280, 165], [2023, 420, 130, 310, 190],
      [2024, 430, 150, 330, 200], [2025, 420, 140, 320, 195],
      [2026, 420, 145, 325, 198],
    ]),
  }),

  // Eight months old, already going hard.
  rookie: profile({
    login: "rookie", name: "New Trainer", accountAgeYears: 0.7,
    followers: 12, publicRepos: 9, starsEarned: 23, topRepoStars: 14,
    commitsThisYear: 540, contributionsThisYear: 610, activeDaysThisYear: 190,
    longestStreak: 41, languageCount: 5, topLanguage: "Python",
    years: years([[2026, 540, 18, 4, 9]]),
  }),

  // One famous repo, abandoned; nothing else going on.
  oneHit: profile({
    login: "onehit", name: "One Hit", accountAgeYears: 11,
    followers: 4_900, publicRepos: 6,
    starsEarned: 41_000, topRepoStars: 39_800, topRepoName: "that-library",
    commitsThisYear: 24, contributionsThisYear: 30, activeDaysThisYear: 14,
    languageCount: 3,
    years: years([
      [2016, 1400, 40, 20, 60], [2017, 1100, 30, 18, 40], [2018, 420, 12, 8, 20],
      [2019, 180, 6, 4, 10], [2020, 90, 3, 2, 6], [2021, 60, 2, 1, 4],
      [2022, 40, 1, 1, 3], [2023, 30, 1, 0, 2], [2024, 26, 0, 0, 1],
      [2025, 25, 0, 0, 1], [2026, 24, 0, 0, 1],
    ]),
  }),

  // Weekends only, no audience, steady for years.
  weekender: profile({
    login: "weekender", name: "Weekend Dev", accountAgeYears: 6,
    followers: 34, publicRepos: 17, starsEarned: 90, topRepoStars: 40,
    commitsThisYear: 380, activeDaysThisYear: 120, weekendRatio: 0.46,
    longestStreak: 18, languageCount: 7, topLanguage: "Rust",
    years: years([
      [2021, 300, 10, 4, 8], [2022, 340, 12, 5, 9], [2023, 360, 11, 6, 10],
      [2024, 370, 13, 5, 11], [2025, 390, 12, 6, 10], [2026, 380, 14, 7, 12],
    ]),
  }),
};

let failures = 0;
const check = (label: string, ok: boolean, detail: string) => {
  if (!ok) failures++;
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : ` — ${detail}`}`);
};

for (const [key, p] of Object.entries(FIXTURES)) {
  const s = buildStats(p);
  const level = trainerLevel(s, p);
  const team = pickTeam(p, s);

  console.log(`\n${"─".repeat(68)}\n${p.name}  (@${key})`);
  console.log(`  level ${level}  ${rankFor(level)}  type ${typeFor(p)}`);
  console.log(
    "  stats  " +
      (Object.entries(s) as [string, number][])
        .map(([k, v]) => `${k.toUpperCase()} ${String(v).padStart(2)}`)
        .join("  "),
  );
  console.log(`  report "${blurbFor(p, s)}."`);
  for (const t of team) {
    console.log(`  ${t.slot.padEnd(9)} ${t.name.padEnd(11)} ${t.reason}`);
  }
  console.log(
    "  runners-up " +
      rankAll(p, s).slice(0, 6).map((r) => `${r.name} ${r.fit.toFixed(2)}`).join(", "),
  );

  check(`${key}: three distinct picks`, new Set(team.map((t) => t.dex)).size === 3,
    `got ${team.length} picks`);
  check(`${key}: every metric inside 1..99`,
    buildMetrics(p).every((m) => m.score >= 1 && m.score <= 99), "out of range");
  check(`${key}: level inside 1..99`, level >= 1 && level <= 99, `got ${level}`);
}

// The headline claim: different careers must get different teams.
const signatures = Object.entries(FIXTURES).map(
  ([k, p]) => [k, pickTeam(p, buildStats(p)).map((t) => t.name).join("/")] as const,
);
console.log(`\n${"─".repeat(68)}`);
for (const [k, sig] of signatures) console.log(`  ${k.padEnd(11)} ${sig}`);
check(
  "every fixture gets a different team",
  new Set(signatures.map(([, sig]) => sig)).size === signatures.length,
  "two fixtures collided",
);

// Determinism.
const once = pickTeam(FIXTURES.torvalds, buildStats(FIXTURES.torvalds));
const twice = pickTeam(FIXTURES.torvalds, buildStats(FIXTURES.torvalds));
check("same profile yields the same team twice",
  JSON.stringify(once) === JSON.stringify(twice), "non-deterministic");

console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}\n`);
process.exit(failures === 0 ? 0 : 1);
