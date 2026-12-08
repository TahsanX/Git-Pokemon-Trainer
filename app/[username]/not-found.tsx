import Link from "next/link";

export default function NotFound() {
  return (
    <div className="err">
      <h2>No such trainer.</h2>
      <p>
        GitHub has never heard of that username. Check the spelling — handles are
        letters, numbers and hyphens only.
      </p>
      <Link className="btn b2" href="/" style={{ display: "inline-grid", padding: "0 28px" }}>
        TRY ANOTHER
      </Link>
    </div>
  );
}
