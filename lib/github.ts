import "server-only";
import type { LanguageSlice, RawProfile, YearRow } from "./types";

const ENDPOINT = "https://api.github.com/graphql";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly kind: "not-found" | "no-token" | "rate-limit" | "upstream",
  ) {
    super(message);
  }
}

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new GitHubError(
      "GITHUB_TOKEN is not set. Copy .env.example to .env.local and add a token.",
      "no-token",
    );
  }

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      authorization: `bearer ${token}`,
      "content-type": "application/json",
      // GitHub asks automated clients to identify themselves.
      "user-agent": "gitdex",
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 60 * 60 * 6 },
  });

  if (res.status === 401 || res.status === 403) {
    throw new GitHubError("GitHub rejected the token, or the rate limit is spent.", "rate-limit");
  }
  if (!res.ok) {
    throw new GitHubError(`GitHub returned ${res.status}.`, "upstream");
  }

  const body = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (body.errors?.length) {
    const notFound = body.errors.some((e) => e.type === "NOT_FOUND");
    throw new GitHubError(body.errors[0].message, notFound ? "not-found" : "upstream");
  }
  if (!body.data) throw new GitHubError("GitHub returned an empty response.", "upstream");
  return body.data;
}

const BASE_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 480)
      bio
      createdAt
      followers { totalCount }
      following { totalCount }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          stargazerCount
          forkCount
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks { contributionDays { contributionCount weekday } }
        }
      }
    }
  }
`;

type BaseResponse = {
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    createdAt: string;
    followers: { totalCount: number };
    following: { totalCount: number };
    repositories: {
      totalCount: number;
      nodes: {
        name: string;
        stargazerCount: number;
        forkCount: number;
        languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
      }[];
    };
    contributionsCollection: {
      totalCommitContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: { contributionDays: { contributionCount: number; weekday: number }[] }[];
      };
    };
  } | null;
};

type YearResponse = Record<
  string,
  {
    totalCommitContributions: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    totalIssueContributions: number;
    contributionCalendar: { totalContributions: number };
  }
>;

/**
 * GitHub only reports a contribution window of one year at a time, so the
 * career history is assembled from one aliased sub-query per calendar year.
 */
function buildYearsQuery(fromYear: number, toYear: number): string {
  const fields = `
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      contributionCalendar { totalContributions }`;

  const blocks: string[] = [];
  for (let y = fromYear; y <= toYear; y++) {
    blocks.push(
      `    y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") {${fields}\n    }`,
    );
  }
  return `query ($login: String!) {\n  user(login: $login) {\n${blocks.join("\n")}\n  }\n}`;
}

function longestRun(days: { contributionCount: number }[]): number {
  let best = 0;
  let run = 0;
  for (const d of days) {
    if (d.contributionCount > 0) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

export async function fetchProfile(login: string): Promise<RawProfile> {
  const base = await gql<BaseResponse>(BASE_QUERY, { login });
  const user = base.user;
  if (!user) throw new GitHubError(`No GitHub user called "${login}".`, "not-found");

  const createdYear = new Date(user.createdAt).getUTCFullYear();
  const thisYear = new Date().getUTCFullYear();
  const years = await gql<{ user: YearResponse }>(
    buildYearsQuery(createdYear, thisYear),
    { login },
  );

  const yearRows: YearRow[] = [];
  for (let y = createdYear; y <= thisYear; y++) {
    const c = years.user[`y${y}`];
    if (!c) continue;
    yearRows.push({
      year: y,
      commits: c.totalCommitContributions,
      prs: c.totalPullRequestContributions,
      reviews: c.totalPullRequestReviewContributions,
      issues: c.totalIssueContributions,
      total: c.contributionCalendar.totalContributions,
    });
  }

  const repos = user.repositories.nodes ?? [];
  const starsEarned = repos.reduce((n, r) => n + r.stargazerCount, 0);
  const forksEarned = repos.reduce((n, r) => n + r.forkCount, 0);
  const top = repos[0] ?? null;

  const bytesByLang = new Map<string, { bytes: number; color: string | null }>();
  for (const r of repos) {
    for (const e of r.languages.edges) {
      const prev = bytesByLang.get(e.node.name);
      bytesByLang.set(e.node.name, {
        bytes: (prev?.bytes ?? 0) + e.size,
        color: e.node.color ?? prev?.color ?? null,
      });
    }
  }
  const totalBytes = [...bytesByLang.values()].reduce((n, v) => n + v.bytes, 0) || 1;
  const languages: LanguageSlice[] = [...bytesByLang.entries()]
    .map(([name, v]) => ({ name, color: v.color, share: v.bytes / totalBytes }))
    .sort((a, b) => b.share - a.share);

  const days = user.contributionsCollection.contributionCalendar.weeks.flatMap(
    (w) => w.contributionDays,
  );
  const activeDaysThisYear = days.filter((d) => d.contributionCount > 0).length;
  const weekendContribs = days
    .filter((d) => d.weekday === 0 || d.weekday === 6)
    .reduce((n, d) => n + d.contributionCount, 0);
  const allContribs = days.reduce((n, d) => n + d.contributionCount, 0) || 1;

  const lifetime = yearRows.reduce(
    (acc, r) => {
      acc.total += r.total;
      acc.prs += r.prs;
      acc.reviews += r.reviews;
      acc.issues += r.issues;
      return acc;
    },
    { total: 0, prs: 0, reviews: 0, issues: 0 },
  );

  const ageMs = Date.now() - new Date(user.createdAt).getTime();

  return {
    login: user.login,
    name: user.name?.trim() || user.login,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    createdAt: user.createdAt,
    accountAgeYears: ageMs / (365.25 * 24 * 3600 * 1000),

    followers: user.followers.totalCount,
    following: user.following.totalCount,

    publicRepos: user.repositories.totalCount,
    starsEarned,
    topRepoStars: top?.stargazerCount ?? 0,
    topRepoName: top?.name ?? null,
    forksEarned,

    commitsThisYear: user.contributionsCollection.totalCommitContributions,
    contributionsThisYear: user.contributionsCollection.contributionCalendar.totalContributions,
    lifetimeContributions: lifetime.total,
    lifetimePRs: lifetime.prs,
    lifetimeReviews: lifetime.reviews,
    lifetimeIssues: lifetime.issues,

    activeDaysThisYear,
    longestStreak: longestRun(days),
    weekendRatio: weekendContribs / allContribs,

    languages,
    languageCount: languages.length,
    topLanguage: languages[0]?.name ?? null,

    years: yearRows,
  };
}
