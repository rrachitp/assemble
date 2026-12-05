import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, FolderGit2, Link2, UserPlus, GraduationCap } from "lucide-react";
import { Avatar } from "./ui";
import InviteDialog from "./InviteDialog";
import { RatingBadge } from "./Rating";

// Props: u = user with match { percent, reasons }, myTeams = open teams I lead, teamId = team being matched for
export default function UserCard({ u, myTeams = [], teamId }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="card card-body">
      <div className="person">
        <Avatar name={u.name} size={44} />
        <div className="grow">
          <h3 className="truncate"><Link to={"/users/" + u._id} className="plain-link">{u.name}</Link></h3>
          <div className="muted truncate">{[u.college, u.courseYear].filter(Boolean).join(" · ") || "No college added"}</div>
        </div>
        <div className="match" title="Match score">
          <b>{u.match.percent}%</b>
          <span>match</span>
        </div>
      </div>

      <div className="bar" style={{ margin: "12px 0 10px" }}><div style={{ width: u.match.percent + "%" }} /></div>

      <div className="chips">
        {u.roles.map((r) => <span key={r} className="badge tertiary">{r}</span>)}
        {u.skills.map((s) => <span key={s} className="badge outline">{s}</span>)}
      </div>

      <div className="hk-meta" style={{ marginTop: 8 }}>
        <RatingBadge rating={u.rating} showCompleted />
        <span><GraduationCap />{u.experience}</span>
        <span className="badge" style={{ margin: 0 }}>
          <span className="dot" style={{ background: u.available ? "var(--success)" : "var(--outline)" }} />
          {u.available ? "Available" : "Busy"}
        </span>
        {u.inOtherTeam && <span className="badge yellow" style={{ margin: 0 }}>In another team for this hackathon</span>}
      </div>

      {u.match.reasons.length > 0 && (
        <ul className="reasons">
          {u.match.reasons.map((r) => <li key={r}><Check />{r}</li>)}
        </ul>
      )}

      <div className="spacer" />
      <div className="card-foot">
        {u.github && <a className="btn text small" href={u.github} target="_blank" rel="noreferrer"><FolderGit2 />GitHub</a>}
        {u.linkedin && <a className="btn text small" href={u.linkedin} target="_blank" rel="noreferrer"><Link2 />LinkedIn</a>}
        <button className="btn small" disabled={u.inOtherTeam} onClick={() => setOpen(true)}><UserPlus /> Invite</button>
      </div>

      {open && <InviteDialog open person={u} teams={myTeams} defaultTeam={teamId} onClose={() => setOpen(false)} />}
    </div>
  );
}
