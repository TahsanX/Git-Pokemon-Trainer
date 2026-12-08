import {
  bestSeasons, blurbFor, buildMetrics, buildStats, rankFor, trainerLevel, typeFor,
} from "./scoring";
import { buildBadges, pickTeam } from "./team";
import type { RawProfile, TrainerCard } from "./types";

/** Raw GitHub facts in, finished trainer card out. Pure — no network, no env. */
export function assembleCard(raw: RawProfile): TrainerCard {
  const stats = buildStats(raw);
  const level = trainerLevel(stats, raw);

  return {
    raw,
    stats,
    metrics: buildMetrics(raw),
    level,
    rank: rankFor(level),
    type: typeFor(raw),
    blurb: blurbFor(raw, stats),
    team: pickTeam(raw, stats),
    badges: buildBadges(raw),
    bestSeasons: bestSeasons(raw.years),
  };
}
