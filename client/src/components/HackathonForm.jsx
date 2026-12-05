import { useState } from "react";
import api, { errMsg, DOMAINS } from "../api";

const emptyForm = { name: "", description: "", domain: "Web", mode: "Online", startDate: "", endDate: "", deadline: "", minTeam: 1, maxTeam: 4, prize: "", link: "" };
const inputDate = (d) => (d ? d.slice(0, 10) : "");

export default function HackathonForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(
    initial ? { ...emptyForm, ...initial, startDate: inputDate(initial.startDate), endDate: inputDate(initial.endDate), deadline: inputDate(initial.deadline) } : emptyForm
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Name is required");
    if (form.startDate && form.endDate && form.endDate < form.startDate) return setError("End date must be after the start date");
    setBusy(true);
    try {
      const { status, createdBy, _id, __v, createdAt, updatedAt, ...body } = form;
      if (initial?._id) await api.put("/hackathons/" + initial._id, body);
      else await api.post("/hackathons", body);
      onSaved(initial?._id ? "Hackathon updated" : "Hackathon added");
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={save}>
      {error && <div className="alert">{error}</div>}
      <label>Name</label>
      <input name="name" value={form.name} onChange={change} autoFocus />
      <div className="form-grid">
        <div><label>Domain</label><select name="domain" value={form.domain} onChange={change}>{DOMAINS.map((d) => <option key={d}>{d}</option>)}</select></div>
        <div><label>Mode</label><select name="mode" value={form.mode} onChange={change}><option>Online</option><option>Offline</option></select></div>
        <div><label>Start date</label><input type="date" name="startDate" value={form.startDate} onChange={change} /></div>
        <div><label>End date</label><input type="date" name="endDate" value={form.endDate} onChange={change} /></div>
        <div><label>Registration deadline</label><input type="date" name="deadline" value={form.deadline} onChange={change} /></div>
        <div><label>Prize</label><input name="prize" value={form.prize} onChange={change} placeholder="e.g. Rs 50,000" /></div>
        <div><label>Min team size</label><input type="number" min="1" name="minTeam" value={form.minTeam} onChange={change} /></div>
        <div><label>Max team size</label><input type="number" min="1" name="maxTeam" value={form.maxTeam} onChange={change} /></div>
      </div>
      <label>Registration link</label>
      <input name="link" value={form.link} onChange={change} placeholder="https://" />
      <label>Description</label>
      <textarea name="description" rows="2" value={form.description} onChange={change} />
      <div className="form-actions">
        <button type="button" className="btn text" onClick={onCancel}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? "Saving…" : initial?._id ? "Save changes" : "Add hackathon"}</button>
      </div>
    </form>
  );
}
