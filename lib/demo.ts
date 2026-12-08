import { assembleCard } from "./assemble";
import type { RawProfile, TrainerCard, YearRow } from "./types";

const years = (rows: [number, number, number, number][]): YearRow[] =>
  rows.map(([year, commits, prs, reviews]) => ({
    year, commits, prs, reviews, issues: 0,
    total: commits + prs + reviews,
  }));

/**
 * A real contribution history, frozen, so the app is viewable before anyone
 * sets up a GitHub token. Powers /demo only — every other route reads live.
 */
export const DEMO_PROFILE: RawProfile = {
  login: "torvalds",
  name: "Linus Torvalds",
  avatarUrl: "https://avatars.githubusercontent.com/u/1024025?s=480&v=4",
  bio: null,
  createdAt: "2011-09-03T15:26:22Z",
  accountAgeYears: 15.3,

  followers: 334_407,
  following: 0,

  publicRepos: 8,
  starsEarned: 270_131,
  topRepoStars: 257_748,
  topRepoName: "linux",
  forksEarned: 56_000,

  commitsThisYear: 3_902,
  contributionsThisYear: 3_761,
  lifetimeContributions: 39_507,
  lifetimePRs: 87,
  lifetimeReviews: 27,
  lifetimeIssues: 10,

  activeDaysThisYear: 358,
  longestStreak: 340,
  weekendRatio: 0.27,

  languages: [
    { name: "C", color: "#555555", share: 0.883 },
    { name: "Assembly", color: "#6E4C13", share: 0.117 },
  ],
  languageCount: 2,
  topLanguage: "C",

  years: years([
    [2011, 2085, 0, 0], [2012, 2289, 0, 0], [2013, 2046, 0, 0], [2014, 2086, 0, 0],
    [2015, 2009, 0, 0], [2016, 2275, 0, 0], [2017, 2314, 15, 0], [2018, 2176, 17, 3],
    [2019, 2382, 18, 1], [2020, 2635, 20, 6], [2021, 2415, 4, 6], [2022, 2601, 6, 7],
    [2023, 2506, 2, 1], [2024, 2888, 3, 1], [2025, 2922, 0, 0], [2026, 3754, 2, 2],
  ]),
};

export const demoCard = (): TrainerCard => assembleCard(DEMO_PROFILE);
