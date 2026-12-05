import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg, ROLES } from "../api";
import { Modal, useToast } from "./Feedback";

// Props: person = user to invite, teams = open teams I lead, defaultTeam = preselected team id
export default function InviteDialog({ open, onClose, person, teams, defaultTeam }) {
  const toast = useToast();
  const [teamId, setTeamId] = useState(defaultTeam || "");
  const [role, setRole] = useState(person.roles?.[0] || ROLES[0]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const chosen = teamId || teams[0]?._id;

  const send = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await api.post("/requests/invite", { userId: person._id, teamId: chosen, role, message });
      toast("Invitation sent to " + person.name);
      setMessage("");
      onClose(true);
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={() => onClose(false)} title={"Invite " + person.name}>
      {teams.length === 0 ? (
        <>
          <p className="dialog-body">You need to lead a team with free spots before you can invite someone.</p>
          <div className="form-actions">
            <button className="btn text" onClick={() => onClose(false)}>Close</button>
            <Link className="btn" to="/teams/new">Create a team</Link>
          </div>
        </>
      ) : (
        <form onSubmit={send}>
          {error && <div className="alert">{error}</div>}
          <label>Team</label>
          <select value={chosen} onChange={(e) => setTeamId(e.target.value)}>
            {teams.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.hackathon?.name})</option>)}
          </select>
          <label>Role for {person.name.split(" ")[0]}</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label>Message (optional)</label>
          <textarea rows="3" maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Say why you'd like them on the team" />
          <div className="form-actions">
            <button type="button" className="btn text" onClick={() => onClose(false)}>Cancel</button>
            <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send invitation"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
