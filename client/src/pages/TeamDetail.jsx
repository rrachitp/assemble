import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Trophy, Crown, Pencil, Trash2, UserMinus, Lock, LogOut, UserSearch, Flag } from "lucide-react";
import api, { errMsg, ROLES } from "../api";
import { useAuth } from "../context/AuthContext";
import ReadinessBar from "../components/ReadinessBar";
import { Avatar } from "../components/ui";
import { useConfirm, useToast } from "../components/Feedback";
import { RateDialog } from "../components/Rating";

export default function TeamDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [team, setTeam] = useState(null);
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [toRate, setToRate] = useState([]);
  const [rating, setRating] = useState(null);

  useEffect(() => { load(); loadToRate(); }, [id]);

  const loadToRate = () =>
    api.get("/reviews/pending").then((r) => setToRate(r.data.find((g) => g.team._id === id)?.teammates.map((p) => p._id) || [])).catch(() => {});

  async function load() {
    try {
      const { data } = await api.get("/teams/" + id);
      setTeam(data);
      setRole(data.readiness.missingRoles[0] || data.positions[0] || ROLES[0]);
    } catch (err) { setError(errMsg(err)); }
  }

  if (error && !team) return <div className="alert">{error}</div>;
  if (!team) return <div className="skeleton" />;

  const isLeader = team.leader._id === user._id;
  const isMember = team.members.some((m) => m.user._id === user._id);

  const sendRequest = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/requests", { teamId: id, role, message });
      setSent(true);
      toast("Request sent to " + team.leader.name);
    } catch (err) { setError(errMsg(err)); }
  };

  const removeMember = async (m) => {
    const ok = await confirm({ title: "Remove member?", body: `${m.user.name} will be removed from ${team.name}.`, confirmText: "Remove", danger: true });
    if (!ok) return;
    try { await api.delete("/teams/" + id + "/members/" + m.user._id); toast(m.user.name + " removed"); load(); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  const leaveTeam = async () => {
    const body = isLeader && team.memberCount > 1
      ? `Leadership will pass to ${team.members.find((m) => m.user._id !== user._id).user.name}. Pending invitations you sent will be cancelled.`
      : team.memberCount === 1 ? "You are the only member, so the team will be deleted." : `You will be removed from ${team.name}.`;
    if (!(await confirm({ title: "Leave this team?", body, confirmText: "Leave", danger: true }))) return;
    try { const { data } = await api.delete("/teams/" + id + "/leave"); toast(data.message); navigate("/teams"); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  const deleteTeam = async () => {
    const ok = await confirm({ title: "Delete this team?", body: "All members and pending requests for this team will be removed. This cannot be undone.", confirmText: "Delete team", danger: true });
    if (!ok) return;
    try { await api.delete("/teams/" + id); toast("Team deleted"); navigate("/teams"); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <Link to="/teams" className="btn text small" style={{ marginLeft: -10, marginBottom: 8 }}><ArrowLeft /> All teams</Link>

      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 10 }}>
            <h1>{team.name}</h1>
            <span className={"badge " + (team.ended ? "plain" : team.status === "Open" ? "green" : "yellow")} style={{ margin: 0 }}>{team.ended ? "Ended" : team.status}</span>
            {!team.isPublic && <span className="badge outline" style={{ margin: 0 }}><Lock />Private</span>}
          </div>
          <div className="hk-meta">
            <span><Trophy />{team.hackathon ? <Link to={"/hackathons/" + team.hackathon._id} className="plain-link">{team.hackathon.name}</Link> : "Hackathon removed"}</span>
            <span><Crown />Led by {team.leader.name}</span>
            <span><span className="mono">{team.memberCount}/{team.maxSize}</span> members</span>
          </div>
        </div>
        {isMember && !team.ended && (
          <div className="row">
            {isLeader && team.status === "Open" && <Link to={"/teammates?team=" + id} className="btn tonal"><UserSearch /> Find people</Link>}
            {isLeader && <Link to={"/teams/" + id + "/edit"} className="btn outline"><Pencil /> Edit</Link>}
            <button className="btn danger-text" onClick={leaveTeam}><LogOut /> Leave</button>
            {isLeader && <button className="btn danger-text" onClick={deleteTeam}><Trash2 /> Delete</button>}
          </div>
        )}
      </div>

      {team.ended && (
        <div className="alert info">
          <Flag />
          <span>
            {team.hackathon?.name} has ended, so this team is locked.
            {isMember && (toRate.length > 0 ? ` Rate your teammates below (${toRate.length} left).` : " You have rated all your teammates.")}
          </span>
        </div>
      )}

      <div className="two-col">
        <div className="stack" style={{ gap: 20 }}>
          <div className="card">
            <h3 style={{ marginBottom: 4 }}>Readiness</h3>
            <ReadinessBar r={team.readiness} />
          </div>

          <div>
            <h2 style={{ marginTop: 0 }}>Members</h2>
            <div className="list">
              {team.members.map((m) => (
                <div key={m.user._id} className="list-row">
                  <Avatar name={m.user.name} size={40} />
                  <div className="grow">
                    <div className="row" style={{ gap: 6 }}>
                      <h3><Link to={"/users/" + m.user._id} className="plain-link">{m.user.name}</Link></h3>
                      {m.user._id === team.leader._id && <span className="badge yellow" style={{ margin: 0 }}><Crown />Leader</span>}
                      {m.user._id === user._id && <span className="badge plain" style={{ margin: 0 }}>You</span>}
                    </div>
                    <div className="muted">{m.role}{m.user.college ? " · " + m.user.college : ""}</div>
                    <div className="chips" style={{ marginTop: 4 }}>{m.user.skills.map((s) => <span key={s} className="badge outline">{s}</span>)}</div>
                  </div>
                  {isLeader && !team.ended && m.user._id !== team.leader._id && (
                    <button className="icon-btn danger" title="Remove member" onClick={() => removeMember(m)}><UserMinus /></button>
                  )}
                  {team.ended && toRate.includes(m.user._id) && (
                    <button className="btn small" onClick={() => setRating({ _id: m.user._id, name: m.user.name, role: m.role })}>Rate</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          {(team.description || team.requiredSkills.length > 0) && (
            <div className="card">
              <h3>About</h3>
              {team.description && <p style={{ marginTop: 6, color: "var(--on-surface-variant)" }}>{team.description}</p>}
              {team.requiredSkills.length > 0 && (
                <>
                  <div className="label" style={{ margin: "14px 0 6px" }}>Skills needed</div>
                  <div className="chips">{team.requiredSkills.map((s) => <span key={s} className="badge outline">{s}</span>)}</div>
                </>
              )}
            </div>
          )}

          {!isMember && !team.ended && (
            <div className="card">
              <h3>Ask to join</h3>
              {team.status === "Full" ? <p className="muted" style={{ marginTop: 6 }}>This team is full.</p>
                : sent ? <p className="success">Request sent. You can follow it on the Requests page.</p> : (
                <form onSubmit={sendRequest}>
                  {error && <div className="alert" style={{ marginTop: 10 }}>{error}</div>}
                  <label>Role you would fill</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    {(team.positions.length ? team.positions : ROLES).map((p) => <option key={p}>{p}</option>)}
                  </select>
                  <label>Message to {team.leader.name.split(" ")[0]}</label>
                  <textarea rows="3" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="A line about your skills" />
                  <button className="btn block" style={{ marginTop: 16 }}>Send request</button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {rating && <RateDialog team={{ _id: team._id, name: team.name }} person={rating} onClose={(saved) => { setRating(null); if (saved) loadToRate(); }} />}
    </div>
  );
}
