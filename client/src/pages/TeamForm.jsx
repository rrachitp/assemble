import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api, { errMsg, ROLES } from "../api";
import { ChipSelect } from "../components/ui";
import SkillInput from "../components/SkillInput";
import { useToast } from "../components/Feedback";

export default function TeamForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [hackathons, setHackathons] = useState([]);
  const [form, setForm] = useState({ name: "", description: "", hackathon: params.get("hackathon") || "", maxSize: 4, myRole: ROLES[0], positions: [], skills: [], isPublic: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/hackathons").then((res) => setHackathons(res.data));
    if (id) {
      api.get("/teams/" + id).then((res) => {
        const t = res.data;
        setForm({ name: t.name, description: t.description || "", hackathon: t.hackathon?._id || "", maxSize: t.maxSize, myRole: ROLES[0], positions: t.positions, skills: t.requiredSkills, isPublic: t.isPublic });
      });
    }
  }, [id]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const h = hackathons.find((x) => x._id === form.hackathon);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const size = Number(form.maxSize);
    if (!form.name.trim()) return setError("Team name is required");
    if (!form.hackathon) return setError("Please select a hackathon");
    if (size < 2) return setError("Team size must be at least 2");
    if (h && (size < h.minTeam || size > h.maxTeam)) return setError(`${h.name} allows teams of ${h.minTeam}–${h.maxTeam} people`);
    if (form.positions.length > size) return setError("You chose more positions than the team size");

    const body = {
      name: form.name, description: form.description, hackathon: form.hackathon,
      maxSize: size, myRole: form.myRole, positions: form.positions, requiredSkills: form.skills, isPublic: form.isPublic,
    };
    setBusy(true);
    try {
      if (id) await api.put("/teams/" + id, body);
      else await api.post("/teams", body);
      toast(id ? "Team updated" : "Team created");
      navigate(id ? "/teams/" + id : "/teams");
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  const choices = hackathons.filter((x) => x.registrationOpen || x._id === form.hackathon);

  return (
    <div className="form-wide" style={{ margin: "0 auto" }}>
      <Link to={id ? "/teams/" + id : "/teams"} className="btn text small" style={{ marginLeft: -10, marginBottom: 8 }}><ArrowLeft /> Back</Link>
      <h1 style={{ marginBottom: 16 }}>{id ? "Edit team" : "Create a team"}</h1>

      <form className="card" style={{ padding: 24 }} onSubmit={handleSubmit}>
        {error && <div className="alert">{error}</div>}

        <div className="form-section">
          <h3>Basics</h3>
          <label>Team name</label>
          <input name="name" maxLength={60} value={form.name} onChange={change} />
          <label>What are you building?</label>
          <textarea name="description" rows="3" maxLength={500} value={form.description} onChange={change} />
          <div className="form-grid">
            <div>
              <label>Hackathon</label>
              <select name="hackathon" value={form.hackathon} onChange={change} disabled={!!id}>
                <option value="">Select…</option>{choices.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
              </select>
              {!id && <div className="field-hint">Only hackathons still open for registration</div>}
            </div>
            <div>
              <label>Team size (including you)</label>
              <input type="number" min={h?.minTeam > 2 ? h.minTeam : 2} max={h?.maxTeam || 10} name="maxSize" value={form.maxSize} onChange={change} />
              {h && <div className="field-hint">{h.name} allows {h.minTeam}–{h.maxTeam} people</div>}
            </div>
            {!id && (
              <div>
                <label>Your role</label>
                <select name="myRole" value={form.myRole} onChange={change}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
              </div>
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Positions to fill</h3>
          <p className="muted" style={{ marginBottom: 10 }}>Used for team readiness and for matching people. Include your own role.</p>
          <ChipSelect options={ROLES} value={form.positions} onChange={(positions) => setForm({ ...form, positions })} />
          <label>Required skills</label>
          <SkillInput value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
        </div>

        <div className="form-section">
          <label className="switch-row">
            <span>
              Public team
              <span className="muted" style={{ display: "block" }}>Show this team on the Teams page so others can ask to join</span>
            </span>
            <input type="checkbox" className="switch" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
          </label>
        </div>

        <div className="form-actions">
          <Link to={id ? "/teams/" + id : "/teams"} className="btn text">Cancel</Link>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : id ? "Save changes" : "Create team"}</button>
        </div>
      </form>
    </div>
  );
}
