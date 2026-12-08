import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer, TopBar } from "@/components/Chrome";
import { SPRITE } from "@/lib/team";

export default function Home() {
  async function scout(formData: FormData) {
    "use server";
    const raw = String(formData.get("username") ?? "").trim();
    // Accept a full profile URL as well as a bare handle.
    const login = raw.replace(/^https?:\/\/(www\.)?github\.com\//i, "").split(/[/?#]/)[0];
    if (!/^[A-Za-z0-9-]{1,39}$/.test(login)) return;
    redirect(`/${login}`);
  }

  return (
    <>
      <div className="wrap" style={{ paddingBottom: 0 }}>
        <TopBar />
      </div>

      <div className="hero">
        <div>
          <div className="kicker">
            <span className="ball" style={{ width: 14, height: 14 }} />
            GITHUB × POKÉDEX
          </div>
          <h2>
            GET YOUR
            <br />
            TEAM<span>.</span>
          </h2>
          <p className="lede">
            Your GitHub history, read as a trainer card — six stats, a level out
            of 99, and the three Pokémon your commits say you&apos;d actually be
            handed.
          </p>

          <form className="search" action={scout}>
            <input
              name="username"
              placeholder="github username"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="GitHub username"
            />
            <button className="btn b1" type="submit">
              SCOUT ME
            </button>
          </form>
          <p className="try">
            try <Link href="/torvalds">torvalds</Link> ·{" "}
            <Link href="/sindresorhus">sindresorhus</Link> ·{" "}
            <Link href="/gaearon">gaearon</Link> · or your own
          </p>
        </div>

        <div className="showcase">
          {[
            { dex: 6, name: "Charizard", slot: "ace", line: "Huge reach, built alone." },
            { dex: 143, name: "Snorlax", slot: "backbone", line: "A decade, unbroken." },
            { dex: 94, name: "Gengar", slot: "wildcard", line: "Commits, then vanishes." },
          ].map((m) => (
            <div className="mon" data-slot={m.slot} key={m.dex}>
              <div className="role">{m.slot.toUpperCase()}</div>
              <div className="art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SPRITE(m.dex)} alt={m.name} />
              </div>
              <div className="mname">{m.name.toUpperCase()}</div>
              <div className="reason">{m.line}</div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </>
  );
}
