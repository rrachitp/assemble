import { Link } from "react-router-dom";
import { Trophy, Crown } from "lucide-react";
import ReadinessBar from "./ReadinessBar";

// Props: team = team object (with readiness) from the API
export default function TeamCard({ team }) {
  return (
    <div className="card card-body">
      <div className="row space" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
        <div className="grow">
          <h3 className="truncate">{team.name}</h3>
          <div className="hk-meta" style={{ marginTop: 2 }}>
            <span><Trophy />{team.hackathon?.name || "Hackathon removed"}</span>
          </div>
        </div>
        <span className={"badge " + (team.ended ? "plain" : team.status === "Open" ? "green" : "yellow")} style={{ margin: 0 }}>{team.ended ? "Ended" : team.status}</span>
      </div>

      {team.description && <p style={{ margin: "10px 0 0", color: "var(--on-surface-variant)" }}>{team.description}</p>}

      <div className="hk-meta" style={{ marginTop: 10 }}>
        <span><Crown />{team.leader?.name}</span>
        <span>
          <span className="mono">{team.memberCount}/{team.maxSize}</span> members
          <span className="member-dots">
            {Array.from({ length: team.maxSize }, (_, i) => <i key={i} className={i < team.memberCount ? "on" : ""} />)}
          </span>
        </span>
      </div>

      {team.requiredSkills.length > 0 && (
        <div className="chips" style={{ marginTop: 10 }}>
          {team.requiredSkills.map((s) => <span key={s} className="badge outline">{s}</span>)}
        </div>
      )}

      <div className="spacer" />
      <ReadinessBar r={team.readiness} compact />
      <div className="card-foot">
        <Link to={"/teams/" + team._id} className="btn tonal small">View team</Link>
      </div>
    </div>
  );
}
