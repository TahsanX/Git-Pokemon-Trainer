"use client";

import Link from "next/link";

export default function TrainerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const noToken = error.message.includes("GITHUB_TOKEN");

  return (
    <div className="err">
      <h2>{noToken ? "No GitHub token." : "That scout failed."}</h2>
      {noToken ? (
        <p>
          The GraphQL API refuses anonymous requests. Copy <code>.env.example</code> to{" "}
          <code>.env.local</code>, drop in a token with public read access, and restart{" "}
          <code>npm run dev</code>.
        </p>
      ) : (
        <p>
          GitHub didn&apos;t answer the way we expected — it is usually the hourly rate
          limit. Give it a minute and try again.
        </p>
      )}
      <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
        <button className="btn b1" style={{ padding: "0 28px" }} onClick={reset}>
          RETRY
        </button>
        <Link className="btn b2" href="/" style={{ display: "grid", padding: "0 28px" }}>
          HOME
        </Link>
      </div>
    </div>
  );
}
