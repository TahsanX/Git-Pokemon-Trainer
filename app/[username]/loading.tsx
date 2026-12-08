export default function Loading() {
  return (
    <div className="err">
      <div
        className="ball"
        style={{ width: 44, height: 44, margin: "0 auto 22px", animation: "none" }}
      />
      <h2 style={{ fontSize: 24 }}>Scouting…</h2>
      <p>Reading every year of the contribution graph. This takes a second.</p>
    </div>
  );
}
