import Link from "next/link";
import { Footer, TopBar } from "@/components/Chrome";
import { MonCard } from "@/components/MonCard";
import { STAT_LABELS, TYPE_COLORS, type StatKey, type TrainerCard } from "@/lib/types";

const num = (n: number) => n.toLocaleString("en-US");
const short = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000 ? `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`
  : `${n}`;

const tone = (v: number) => (v >= 70 ? "hi" : v >= 40 ? "mid" : "lo");

export function TrainerView({ card }: { card: TrainerCard }) {
  const { raw: p, stats, metrics, team, badges, bestSeasons } = card;
  const bestSeasonTotal = bestSeasons[0]?.total || 1;

  // Each stat shows the metric that drives it most, so the number is legible.
  const statEvidence: Record<StatKey, string> = {
    hp: `${short(p.lifetimeContributions)} contributions`,
    atk: `${short(p.commitsThisYear)} commits`,
    def: `${short(p.lifetimeIssues)} issues`,
    spa: `${short(p.starsEarned)} stars`,
    spd: `${short(p.lifetimeReviews)} reviews`,
    spe: `${p.activeDaysThisYear} active days`,
  };

  const earned = badges.filter((b) => b.earned).length;

  return (
    <>
      <div className="wrap">
        <TopBar back />

        <div className="ident">
          <div className="lvl">
            <div>
              <div className="n">{card.level}</div>
              <div className="t">
                TRAINER
                <br />
                LEVEL
              </div>
            </div>
          </div>
          <div>
            <h1>{p.name}</h1>
            <div className="sub">
              <span className="badge rank">{card.rank}</span>
              <span className="badge" style={{ background: TYPE_COLORS[card.type] }}>
                {card.type.toUpperCase()}
              </span>
              <a
                className="mono"
                href={`https://github.com/${p.login}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                @{p.login}
              </a>
              <span style={{ opacity: 0.35 }}>·</span>
              <span>
                {Math.floor(p.accountAgeYears)} years on the road ·{" "}
                {p.activeDaysThisYear} active days
              </span>
            </div>
            <p className="blurb">
              <b>SCOUTING REPORT</b>
              {card.blurb}.
            </p>
          </div>
        </div>

        <div className="grid">
          {/* ------------------------------------------------ left */}
          <div>
            <div className="panel">
              <div className="pt">TRAINER STATS</div>
              {(Object.keys(STAT_LABELS) as StatKey[]).map((k) => (
                <div className="st" key={k}>
                  <div className="sh">
                    <span>{STAT_LABELS[k]}</span>
                    <span>
                      <em>{statEvidence[k]}</em>
                      <b>{stats[k]}</b>
                    </span>
                  </div>
                  <div className="sb">
                    <i className={tone(stats[k])} style={{ width: `${stats[k]}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="panel">
              <div className="pt">POKÉDEX — LANGUAGES SEEN</div>
              <div className="dex">
                {p.languages.slice(0, 8).map((l) => (
                  <span className="lang" key={l.name}>
                    <span className="dot" style={{ background: l.color ?? "#6b7280" }} />
                    {l.name} <b>{Math.round(l.share * 100)}%</b>
                  </span>
                ))}
                {p.languages.length === 0 && (
                  <span className="lang">No public code yet</span>
                )}
              </div>
              <p className="note" style={{ textAlign: "left", color: "var(--dim2)" }}>
                {p.languageCount} {p.languageCount === 1 ? "type" : "types"} encountered —{" "}
                {p.languageCount <= 3 ? "a specialist, not a collector." : "a broad dex."}
              </p>
            </div>

            <div className="panel">
              <div className="pt">FULL SCOUTING SHEET</div>
              {metrics.map((m) => (
                <div className="st" key={m.key}>
                  <div className="sh">
                    <span>{m.label}</span>
                    <span>
                      <em>
                        {num(m.value)} {m.unit}
                      </em>
                      <b>{m.score}</b>
                    </span>
                  </div>
                  <div className="sb">
                    <i className={tone(m.score)} style={{ width: `${m.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ---------------------------------------------- centre */}
          <div>
            <div className="panel" style={{ padding: 20 }}>
              <div className="pt">YOUR TEAM</div>
              <div className="team">
                {team.map((pick) => (
                  <MonCard key={pick.dex} pick={pick} />
                ))}
              </div>
              <div className="cta">
                <a
                  className="btn b1"
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    `My GitHub says I'd be handed ${team
                      .map((t) => t.name)
                      .join(", ")} — Level ${card.level} ${card.rank}.`,
                  )}&url=${encodeURIComponent(`https://gitdex.dev/${p.login}`)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  SHARE MY TEAM
                </a>
                <Link className="btn b2" href="/how-it-works">
                  WHY THESE THREE? ↗
                </Link>
              </div>
            </div>
          </div>

          {/* ----------------------------------------------- right */}
          <div>
            <div className="panel">
              <div className="pt">GYM BADGES · {earned} / {badges.length}</div>
              <div className="gyms">
                {badges.map((b) => (
                  <div className={`gym${b.earned ? " earned" : ""}`} key={b.key} title={b.detail}>
                    <div className={`gd ${b.earned ? "on" : "off"}`}>{b.icon}</div>
                    <div className="gl">{b.label.toUpperCase()}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="pt">HALL OF FAME SEASONS</div>
              {bestSeasons.map((y, i) => (
                <div className="st" key={y.year}>
                  <div className="sh">
                    <span>{y.year}</span>
                    <span>
                      <em>{num(y.total)} contributions</em>
                      {i < 2 && <b style={{ color: "var(--yellow)" }}>★</b>}
                    </span>
                  </div>
                  <div className="sb">
                    <i className="mid" style={{ width: `${(y.total / bestSeasonTotal) * 100}%` }} />
                  </div>
                </div>
              ))}
              {bestSeasons.length === 0 && (
                <p className="note">No contribution history yet.</p>
              )}
            </div>

            <div className="panel">
              <div className="pt">CAREER</div>
              <div className="st">
                <div className="sh">
                  <span>Biggest repo</span>
                  <span>
                    <em>{p.topRepoName ?? "—"}</em>
                    <b>{short(p.topRepoStars)}</b>
                  </span>
                </div>
              </div>
              <div className="st">
                <div className="sh">
                  <span>Longest streak</span>
                  <span>
                    <b>{p.longestStreak} days</b>
                  </span>
                </div>
              </div>
              <div className="st">
                <div className="sh">
                  <span>Weekend share</span>
                  <span>
                    <b>{Math.round(p.weekendRatio * 100)}%</b>
                  </span>
                </div>
              </div>
              <div className="st">
                <div className="sh">
                  <span>Followers</span>
                  <span>
                    <b>{short(p.followers)}</b>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
