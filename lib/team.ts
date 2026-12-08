import { ROSTER, makeCtx, type Ctx } from "./roster";
import type { Badge, RawProfile, Stats, TeamPick, TeamSlot } from "./types";

const SLOT_ORDER: TeamSlot[] = ["ace", "backbone", "wildcard"];

/**
 * Three picks, greedy and deterministic: the ace is chosen first because it
 * is the headline, then the backbone, then the wildcard from whatever is
 * left. No randomness anywhere — the same profile always gets the same team.
 */
export function pickTeam(p: RawProfile, s: Stats): TeamPick[] {
  const ctx = makeCtx(p, s);
  const used = new Set<number>();
  const team: TeamPick[] = [];

  for (const slot of SLOT_ORDER) {
    const ranked = ROSTER
      .filter((e) => e.slots.includes(slot) && !used.has(e.dex))
      .map((e) => ({
        e,
        score: e.fit(ctx),
        // Tiebreak on how loud the evidence is, not on dex order.
        evidence: e.statline(ctx).reduce((n, s) => n + s.value, 0),
      }))
      .sort((a, b) => b.score - a.score || b.evidence - a.evidence || a.e.dex - b.e.dex);

    const chosen = ranked[0];
    if (!chosen) continue;
    used.add(chosen.e.dex);
    team.push({
      slot,
      dex: chosen.e.dex,
      name: chosen.e.name,
      types: chosen.e.types,
      reason: chosen.e.reason(ctx),
      statline: chosen.e.statline(ctx),
    });
  }

  return team;
}

/** Everything the roster considered, highest fit first. Powers /how-it-works. */
export function rankAll(p: RawProfile, s: Stats) {
  const ctx: Ctx = makeCtx(p, s);
  return ROSTER
    .map((e) => ({ name: e.name, dex: e.dex, slots: e.slots, fit: e.fit(ctx) }))
    .sort((a, b) => b.fit - a.fit);
}

export function buildBadges(p: RawProfile): Badge[] {
  const def = (
    key: string, label: string, icon: string, earned: boolean, detail: string,
  ): Badge => ({ key, label, icon, earned, detail });

  const bestStreak = p.longestStreak;
  const bestYear = Math.max(0, ...p.years.map((y) => y.total));

  return [
    def("first", "First Commit", "⚡", p.lifetimeContributions > 0,
      "Everyone starts here."),
    def("stars", "1K Stars", "★", p.starsEarned >= 1_000,
      `${p.starsEarned.toLocaleString()} stars earned.`),
    def("streak", "100-Day Streak", "🔥", bestStreak >= 100,
      `Longest run: ${bestStreak} days.`),
    def("veteran", "Decade Veteran", "⛰", p.accountAgeYears >= 10,
      `${Math.floor(p.accountAgeYears)} years on GitHub.`),
    def("followers", "1K Followers", "👑", p.followers >= 1_000,
      `${p.followers.toLocaleString()} followers.`),
    def("season", "1,000-Contribution Year", "💎", bestYear >= 1_000,
      `Best season: ${bestYear.toLocaleString()}.`),
    def("prs", "50 PRs Merged", "🤝", p.lifetimePRs >= 50,
      `${p.lifetimePRs.toLocaleString()} pull requests.`),
    def("reviews", "100 Reviews", "🔍", p.lifetimeReviews >= 100,
      `${p.lifetimeReviews.toLocaleString()} code reviews.`),
  ];
}

export const SPRITE = (dex: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dex}.png`;
