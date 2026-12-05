import { READY_TONE } from "../utils";

// Props: r = readiness object from the API, compact = short version for cards
export default function ReadinessBar({ r, compact }) {
  const segments = Array.from({ length: Math.max(r.total, 1) }, (_, i) => i < r.filled);
  return (
    <div>
      <div className="row space">
        <span className="muted">
          {r.total === 0 ? "No positions set" : `${r.filled} of ${r.total} positions filled`}
        </span>
        <span className={"badge " + READY_TONE[r.status]} style={{ margin: 0 }}>
          <span className="dot" />{r.status} · <span className="mono">{r.percent}%</span>
        </span>
      </div>
      <div className={"segments" + (r.status === "Ready" ? " ready" : "")}>
        {segments.map((on, i) => <span key={i} className={on && r.total > 0 ? "on" : ""} />)}
      </div>

      {!compact && (r.missingRoles.length > 0 || r.missingSkills.length > 0) && (
        <div className="stack" style={{ gap: 6, marginTop: 10 }}>
          {r.missingRoles.length > 0 && (
            <div><span className="muted">Missing roles </span>
              <div className="chips">{r.missingRoles.map((x) => <span key={x} className="badge red">{x}</span>)}</div>
            </div>
          )}
          {r.missingSkills.length > 0 && (
            <div><span className="muted">Missing skills </span>
              <div className="chips">{r.missingSkills.map((x) => <span key={x} className="badge outline">{x}</span>)}</div>
            </div>
          )}
        </div>
      )}
      {compact && (r.missingRoles.length > 0) && (
        <div className="muted" style={{ fontSize: 12 }}>Needs: {r.missingRoles.join(", ")}</div>
      )}
    </div>
  );
}
