import Link from "next/link";

export function TopBar({ back = false }: { back?: boolean }) {
  return (
    <div className="top">
      <Link href="/" className="brand">
        <span className="ball" />
        {back ? "GITDEX" : "GITDEX"}
      </Link>
      <div className="pills">
        <Link href="/how-it-works" className="pill">
          how the team is picked ↗
        </Link>
        <a
          className="pill"
          href="https://github.com"
          target="_blank"
          rel="noreferrer noopener"
        >
          ★ Star on GitHub
        </a>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      Stats read live from the GitHub GraphQL API. Pokémon names and artwork are
      the property of Nintendo / Game Freak / The Pokémon Company; this is an
      unofficial fan project.
    </footer>
  );
}
