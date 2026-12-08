export type StatKey = "hp" | "atk" | "def" | "spa" | "spd" | "spe";

export const STAT_LABELS: Record<StatKey, string> = {
  hp: "HP",
  atk: "ATTACK",
  def: "DEFENSE",
  spa: "SP. ATK",
  spd: "SP. DEF",
  spe: "SPEED",
};

export type Stats = Record<StatKey, number>;

export type YearRow = {
  year: number;
  commits: number;
  prs: number;
  reviews: number;
  issues: number;
  total: number;
};

export type LanguageSlice = {
  name: string;
  color: string | null;
  share: number; // 0..1
};

/** The raw, un-scored facts pulled from GitHub. */
export type RawProfile = {
  login: string;
  name: string;
  avatarUrl: string;
  bio: string | null;
  createdAt: string;
  accountAgeYears: number;

  followers: number;
  following: number;

  publicRepos: number;
  starsEarned: number;
  topRepoStars: number;
  topRepoName: string | null;
  forksEarned: number;

  commitsThisYear: number;
  contributionsThisYear: number;
  lifetimeContributions: number;
  lifetimePRs: number;
  lifetimeReviews: number;
  lifetimeIssues: number;

  activeDaysThisYear: number;
  longestStreak: number;
  weekendRatio: number; // 0..1 share of contributions landing Sat/Sun

  languages: LanguageSlice[];
  languageCount: number;
  topLanguage: string | null;

  years: YearRow[];
};

/** A metric as shown in the "trainer stats" / scouting list. */
export type Metric = {
  key: string;
  label: string;
  value: number;
  unit: string;
  score: number; // 0..99
};

export type Rank =
  | "ROOKIE"
  | "TRAINER"
  | "GYM LEADER"
  | "ELITE FOUR"
  | "CHAMPION";

export type TeamSlot = "ace" | "backbone" | "wildcard";

export type TeamPick = {
  slot: TeamSlot;
  dex: number;
  name: string;
  types: string[];
  reason: string;
  statline: { label: string; value: number }[];
};

export type Badge = {
  key: string;
  label: string;
  icon: string;
  earned: boolean;
  detail: string;
};

export type TrainerCard = {
  raw: RawProfile;
  stats: Stats;
  metrics: Metric[];
  level: number;
  rank: Rank;
  type: PokeType;
  blurb: string;
  team: TeamPick[];
  badges: Badge[];
  bestSeasons: YearRow[];
};

export type PokeType =
  | "normal" | "fire" | "water" | "electric" | "grass" | "ice"
  | "fighting" | "poison" | "ground" | "flying" | "psychic" | "bug"
  | "rock" | "ghost" | "dragon" | "dark" | "steel" | "fairy";

export const TYPE_COLORS: Record<PokeType, string> = {
  normal: "#a8a77a", fire: "#ee8130", water: "#6390f0", electric: "#f7d02c",
  grass: "#7ac74c", ice: "#96d9d6", fighting: "#c22e28", poison: "#a33ea1",
  ground: "#e2bf65", flying: "#a98ff3", psychic: "#f95587", bug: "#a6b91a",
  rock: "#b6a136", ghost: "#735797", dragon: "#6f35fc", dark: "#705746",
  steel: "#b7b7ce", fairy: "#d685ad",
};
