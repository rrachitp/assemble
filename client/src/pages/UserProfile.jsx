import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, FolderGit2, Link2, MapPin, School, GraduationCap, UserPlus, User } from "lucide-react";
import api, { errMsg } from "../api";
import { useAuth } from "../context/AuthContext";
import { Avatar, ProgressRing } from "../components/ui";
import InviteDialog from "../components/InviteDialog";
import { RatingBadge, Stars, MIN_RATINGS } from "../components/Rating";
import { fmtShort } from "../utils";

export default function UserProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    setP(null);
    api.get("/users/" + id).then((r) => setP(r.data)).catch((e) => setError(errMsg(e)));
    api.get("/reviews/user/" + id).then((r) => setReviews(r.data)).catch(() => setReviews([]));
    api.get("/teams/mine").then((r) => setMyTeams(r.data.filter((t) => t.leader?._id === user._id && t.status === "Open" && !t.ended))).catch(() => {});
  }, [id]);

  if (error) return <div className="alert">{error}</div>;
  if (!p) return <div className="skeleton" />;
  const isMe = p._id === user._id;

  return (
    <div>
      <Link to="/teammates" className="btn text small" style={{ marginLeft: -10, marginBottom: 8 }}><ArrowLeft /> Find teammates</Link>
      <div className="two-col side-left">
        <aside className="card">
          <Avatar name={p.name} size={72} />
          <h1 style={{ fontSize: 22, marginTop: 12 }}>{p.name}</h1>
          <div className="muted">{p.roles.join(", ") || "No roles chosen"}</div>
          <div style={{ marginTop: 8 }}><RatingBadge rating={p.rating} showCompleted /></div>
          <div className="kv">
            {p.college && <div><School />{p.college}</div>}
            {p.gender && p.gender !== "Prefer not to say" && <div><User />{p.gender}</div>}
            {p.courseYear && <div><GraduationCap />{p.courseYear} · {p.experience}</div>}
            {p.location && <div><MapPin />{p.location}</div>}
            {p.github && <div><FolderGit2 /><a href={p.github} target="_blank" rel="noreferrer">GitHub</a></div>}
            {p.linkedin && <div><Link2 /><a href={p.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></div>}
          </div>
          <div style={{ marginTop: 14 }}>
            <span className="badge" style={{ margin: 0 }}>
              <span className="dot" style={{ background: p.available ? "var(--success)" : "var(--outline)" }} />
              {p.available ? "Available for a team" : "Not looking right now"}
            </span>
          </div>
          {isMe ? <Link to="/profile" className="btn tonal block" style={{ marginTop: 16 }}>Edit my profile</Link>
            : <button className="btn block" style={{ marginTop: 16 }} onClick={() => setInviting(true)}><UserPlus /> Invite to my team</button>}
        </aside>

        <div className="stack" style={{ gap: 16 }}>
          {p.match && (
            <div className="card">
              <div className="row" style={{ flexWrap: "nowrap", gap: 16, alignItems: "flex-start" }}>
                <ProgressRing percent={p.match.percent} size={64} />
                <div className="grow">
                  <h3>Match with you</h3>
                  <ul className="reasons">{p.match.reasons.map((r) => <li key={r}><Check />{r}</li>)}</ul>
                  {p.match.reasons.length === 0 && <p className="muted">Nothing in common yet.</p>}
                </div>
              </div>
            </div>
          )}

          {p.bio && <div className="card"><h3>About</h3><p style={{ marginTop: 6, color: "var(--on-surface-variant)" }}>{p.bio}</p></div>}

          <div className="card">
            <h3>Skills</h3>
            <div className="chips" style={{ marginTop: 8 }}>{p.skills.length ? p.skills.map((s) => <span key={s} className="badge outline">{s}</span>) : <span className="muted">None added</span>}</div>
            <h3 style={{ marginTop: 16 }}>Interested in</h3>
            <div className="chips" style={{ marginTop: 8 }}>{p.domains.length ? p.domains.map((d) => <span key={d} className="badge">{d}</span>) : <span className="muted">None added</span>}</div>
          </div>

          <div>
            <h2 style={{ marginTop: 0 }}>Reviews from teammates</h2>
            {reviews.length === 0 ? <p className="muted">No reviews yet. Reviews appear after a hackathon ends.</p> : (
              <>
                {reviews.length < MIN_RATINGS && <p className="muted" style={{ marginBottom: 8 }}>The average shows once there are at least {MIN_RATINGS} ratings.</p>}
                <div className="list">
                  {reviews.map((r) => (
                    <div key={r._id} className="review">
                      <div className="row space">
                        <Stars value={r.rating} />
                        <span className="muted">{r.team} · {r.hackathon} · {fmtShort(r.createdAt)}</span>
                      </div>
                      {r.comment && <p>{r.comment}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div>
            <h2 style={{ marginTop: 0 }}>Teams</h2>
            {p.teams.length === 0 ? <p className="muted">Not in any public team.</p> : (
              <div className="list">
                {p.teams.map((t) => (
                  <Link key={t._id} to={"/teams/" + t._id} className="list-row row-title">
                    <div className="grow"><h3>{t.name}</h3><div className="muted">{t.hackathon?.name} · as {t.role}</div></div>
                    <span className="mono muted">{t.memberCount}/{t.maxSize}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {inviting && <InviteDialog open person={p} teams={myTeams} onClose={() => setInviting(false)} />}
    </div>
  );
}
