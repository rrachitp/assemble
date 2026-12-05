import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Globe, MapPin, Plus, UsersRound } from "lucide-react";
import api, { errMsg } from "../api";
import { useAuth } from "../context/AuthContext";
import TeamCard from "../components/TeamCard";
import { Empty } from "../components/ui";
import { countdown, fmtDate, STATUS_TONE, hostOf } from "../utils";

export default function HackathonDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [h, setH] = useState(null);
  const [teams, setTeams] = useState(null);
  const [myTeam, setMyTeam] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/hackathons/" + id).then((r) => setH(r.data)).catch((e) => setError(errMsg(e)));
    if (user) {
      api.get("/teams", { params: { hackathon: id } }).then((r) => setTeams(r.data)).catch(() => setTeams([]));
      api.get("/teams/mine").then((r) => setMyTeam(r.data.find((t) => t.hackathon?._id === id) || null)).catch(() => {});
    }
  }, [id, user]);

  if (error) return <div className="alert">{error}</div>;
  if (!h) return <div className="skeleton" />;

  const c = countdown(h.deadline);
  const open = teams?.filter((t) => t.status === "Open") || [];

  return (
    <div>
      <Link to="/hackathons" className="btn text small" style={{ marginLeft: -10, marginBottom: 8 }}><ArrowLeft /> All hackathons</Link>

      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 10 }}>
            <h1>{h.name}</h1>
            <span className={"badge " + STATUS_TONE[h.status]} style={{ margin: 0, textTransform: "capitalize" }}>{h.status}</span>
          </div>
          <div className="hk-meta">
            <span className="badge plain" style={{ margin: 0 }}>{h.domain}</span>
            <span>{h.mode === "Online" ? <Globe /> : <MapPin />}{h.mode}</span>
            {h.registrationOpen && <span className={"badge " + c.tone} style={{ margin: 0 }}>{c.text}</span>}
          </div>
        </div>
        {h.link && (
          <a className="btn outline" href={h.link} target="_blank" rel="noreferrer">Register on {hostOf(h.link)} <ExternalLink /></a>
        )}
      </div>

      <div className="two-col">
        <div className="stack" style={{ gap: 20 }}>
          {h.description && <div className="card"><h3>About</h3><p style={{ marginTop: 6, color: "var(--on-surface-variant)" }}>{h.description}</p></div>}

          <div>
            <div className="section-title" style={{ marginTop: 0 }}>
              <h2>Teams for this hackathon</h2>
              {user && !myTeam && h.registrationOpen && (
                <Link to={"/teams/new?hackathon=" + h._id} className="btn tonal small"><Plus /> Create a team</Link>
              )}
            </div>
            {!user ? (
              <Empty icon={UsersRound} title="Sign in to see teams" action={<Link to="/login" className="btn tonal">Sign in</Link>}>
                {h.teamCount} team(s) have formed so far.
              </Empty>
            ) : teams === null ? <div className="skeleton" /> : teams.length === 0 ? (
              <Empty icon={UsersRound} title="No public teams yet">
                {h.registrationOpen ? "Be the first to start one." : "Registration has closed."}
              </Empty>
            ) : (
              <div className="grid">{teams.map((t) => <TeamCard key={t._id} team={t} />)}</div>
            )}
          </div>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          {myTeam && (
            <div className="alert info" style={{ margin: 0 }}>
              <UsersRound />
              <span>You are in <Link to={"/teams/" + myTeam._id}><b>{myTeam.name}</b></Link> for this hackathon.</span>
            </div>
          )}
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Details</h3>
            <div className="info-grid">
              <div><div className="label">Starts</div><b>{fmtDate(h.startDate)}</b></div>
              <div><div className="label">Ends</div><b>{fmtDate(h.endDate)}</b></div>
              <div><div className="label">Register by</div><b>{fmtDate(h.deadline)}</b></div>
              <div><div className="label">Team size</div><b>{h.minTeam}–{h.maxTeam} people</b></div>
              <div><div className="label">Prize</div><b>{h.prize || "–"}</b></div>
              <div><div className="label">Teams formed</div><b className="mono">{h.teamCount}</b></div>
            </div>
          </div>
          {user && teams && open.length > 0 && !myTeam && h.registrationOpen && (
            <p className="muted">{open.length} team(s) still have open spots. Open one to ask to join.</p>
          )}
        </div>
      </div>
    </div>
  );
}
