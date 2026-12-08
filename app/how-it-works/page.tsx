import { Footer, TopBar } from "@/components/Chrome";
import { ROSTER } from "@/lib/roster";

export const metadata = { title: "How the team is picked — GitDex" };

const STAT_SOURCES: [string, string][] = [
  ["HP", "Lifetime contributions, weighted by how long the account has existed. Endurance."],
  ["ATTACK", "Commits this year. Raw output, nothing else."],
  ["DEFENSE", "Issues opened and closed, plus how many repos you keep standing."],
  ["SP. ATK", "Stars earned and the reach of your single biggest repo. What the work did once it left your machine."],
  ["SP. DEF", "Code reviews and pull requests — time spent protecting other people's work."],
  ["SPEED", "Active days this year, and how densely the commits land."],
];

export default function HowItWorks() {
  return (
    <>
      <div className="wrap">
        <TopBar />
        <div className="prose">
          <h2>How the team is picked.</h2>
          <p>
            No randomness, no personality quiz. Nine numbers come out of the
            GitHub GraphQL API, each one is squashed onto a 1–99 scale, and the
            six trainer stats are weighted mixes of those. The same username
            always produces the same team.
          </p>

          <h3>The six stats</h3>
          <table>
            <thead>
              <tr>
                <th>STAT</th>
                <th>WHAT IT READS</th>
              </tr>
            </thead>
            <tbody>
              {STAT_SOURCES.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>Why a log scale</h3>
          <p>
            These distributions are brutally long-tailed. The distance between 0
            and 50 stars is a real difference in kind; the distance between
            40,000 and 40,050 is noise. Every metric is normalised as{" "}
            <code>log(value + 1) / log(ceiling + 1)</code>, where the ceiling is
            the value that earns roughly 99. Going past the ceiling doesn&apos;t
            overflow — you just stay at 99.
          </p>

          <h3>The three slots</h3>
          <p>
            <strong>Ace</strong> comes from your single strongest signal.{" "}
            <strong>Backbone</strong> comes from the shape of your career —
            longevity, growth, consistency. <strong>Wildcard</strong> comes from
            the weirdest thing in the data: a dead repo with 40,000 stars, a
            weekend-only commit pattern, four hundred PRs and no repos of your
            own.
          </p>
          <p>
            Each of the thirty Pokémon below is an archetype with a condition
            attached, scored from 0 to 1 against your profile. The highest
            scorer eligible for each slot gets picked, in that order, without
            repeats.
          </p>

          <h3>The roster — thirty of Ash&apos;s</h3>
          <table>
            <thead>
              <tr>
                <th>POKÉMON</th>
                <th>ELIGIBLE FOR</th>
              </tr>
            </thead>
            <tbody>
              {ROSTER.map((e) => (
                <tr key={e.dex}>
                  <td>
                    #{e.dex} {e.name}
                  </td>
                  <td>{e.slots.join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>What it can&apos;t see</h3>
          <p>
            Private contributions, work that never touches GitHub, and anything
            inside an organisation that hides its activity. A low score is a
            statement about a public profile, not about a person.
          </p>
        </div>
      </div>
      <Footer />
    </>
  );
}
