import { SPRITE } from "@/lib/team";
import { TYPE_COLORS, type PokeType, type TeamPick } from "@/lib/types";

const SLOT_LABEL: Record<TeamPick["slot"], string> = {
  ace: "ACE",
  backbone: "BACKBONE",
  wildcard: "WILDCARD",
};

/**
 * Every roster reason is written as "<the evidence>. <the read>." — the first
 * sentence is the hard numbers, so it gets the emphasis automatically.
 */
function Reason({ text }: { text: string }) {
  const cut = text.indexOf(". ");
  if (cut === -1) return <div className="reason">{text}</div>;
  return (
    <div className="reason">
      <b>{text.slice(0, cut + 1)}</b> {text.slice(cut + 2)}
    </div>
  );
}

export function MonCard({ pick, compact = false }: { pick: TeamPick; compact?: boolean }) {
  return (
    <div className="mon" data-slot={pick.slot}>
      <div className="role">{SLOT_LABEL[pick.slot]}</div>
      <div className="art">
        {/* Plain <img>: the sprite host is a static CDN and these are never LCP. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SPRITE(pick.dex)} alt={pick.name} loading="lazy" />
      </div>
      <div className="mname">{pick.name.toUpperCase()}</div>
      <div className="types">
        {pick.types.map((t) => (
          <span key={t} className="ty" style={{ background: TYPE_COLORS[t as PokeType] }}>
            {t}
          </span>
        ))}
      </div>
      <Reason text={pick.reason} />
      {!compact && (
        <div className="statline">
          {pick.statline.map((s, i) => (
            <span key={s.label}>
              {i > 0 && <span style={{ opacity: 0.4 }}>· </span>}
              {s.label} <b>{s.value}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
