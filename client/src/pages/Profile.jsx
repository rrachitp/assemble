import { useState } from "react";
import { Mail, GraduationCap, MapPin, School } from "lucide-react";
import api, { errMsg, ROLES, DOMAINS, LEVELS } from "../api";
import { useAuth } from "../context/AuthContext";
import { Avatar, ChipSelect, Segmented, ProgressRing } from "../components/ui";
import { useToast } from "../components/Feedback";
import ThemePanel from "../components/ThemePanel";
import SkillInput from "../components/SkillInput";
import { profileCompletion, isUrl } from "../utils";

export default function Profile() {
  const { user, saveUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user.name || "", college: user.college || "", courseYear: user.courseYear || "",
    bio: user.bio || "", location: user.location || "", github: user.github || "", linkedin: user.linkedin || "",
    experience: user.experience || "Beginner", available: user.available ?? true,
    gender: user.gender || "", dateOfBirth: user.dateOfBirth?.slice(0, 10) || "", phone: user.phone || "",
    skills: user.skills || [], roles: user.roles || [], domains: user.domains || [],
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const { percent } = profileCompletion(user);
  const sixteen = new Date();
  sixteen.setFullYear(sixteen.getFullYear() - 16);
  const maxDob = sixteen.toISOString().slice(0, 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Name is required");
    for (const [field, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
      if (form[field] && !isUrl(form[field])) return setError(`${label} must be a full link starting with https://`);
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) return setError("Enter a 10-digit mobile number");
    if (form.dateOfBirth && form.dateOfBirth > maxDob) return setError("You must be at least 16 years old");
    setBusy(true);
    try {
      const { data } = await api.put("/users/me", form);
      saveUser(data);
      toast("Profile saved");
    } catch (err) {
      setError(errMsg(err));
    } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="page-head"><h1>Profile</h1></div>
      <div className="two-col side-left">
        <aside className="stack profile-side" style={{ gap: 16 }}>
          <div className="card">
            <Avatar name={form.name || user.name} size={72} />
            <h3 style={{ fontSize: 18 }}>{form.name || user.name}</h3>
            <div className="muted">{form.roles[0] || "No role chosen yet"}</div>
            <div className="kv">
              <div><Mail />{user.email}</div>
              {form.college && <div><School />{form.college}</div>}
              {form.courseYear && <div><GraduationCap />{form.courseYear}</div>}
              {form.location && <div><MapPin />{form.location}</div>}
            </div>
            <div className="row" style={{ marginTop: 16, flexWrap: "nowrap" }}>
              <ProgressRing percent={percent} size={44} stroke={5} />
              <span className="muted">of your profile is filled in. A fuller profile gets better matches.</span>
            </div>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div style={{ padding: "16px 16px 0" }}><h3>Appearance</h3></div>
            <ThemePanel />
          </div>
        </aside>

        <form className="card" style={{ padding: 24 }} onSubmit={handleSubmit}>
          {error && <div className="alert">{error}</div>}

          <div className="form-section">
            <h3>About you</h3>
            <div className="form-grid">
              <div><label>Full name</label><input name="name" value={form.name} onChange={change} /></div>
              <div><label>Location</label><input name="location" value={form.location} onChange={change} /></div>
              <div><label>College</label><input name="college" value={form.college} onChange={change} /></div>
              <div><label>Course / year</label><input name="courseYear" value={form.courseYear} onChange={change} /></div>
            </div>
            <label>Short bio</label>
            <textarea name="bio" rows="3" maxLength={500} value={form.bio} onChange={change} placeholder="What do you like building?" />
          </div>

          <div className="form-section">
            <h3>Personal details</h3>
            <p className="muted">Optional. Only gender is shown on your profile; date of birth and phone are visible only to you and the admin.</p>
            <div className="form-grid">
              <div>
                <label>Gender</label>
                <select name="gender" value={form.gender} onChange={change}>
                  <option value="">Not specified</option>
                  {["Female", "Male", "Non-binary", "Prefer not to say"].map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div><label>Date of birth</label><input type="date" name="dateOfBirth" max={maxDob} value={form.dateOfBirth} onChange={change} /></div>
              <div><label>Mobile number</label><input type="tel" name="phone" inputMode="numeric" maxLength={10} placeholder="10 digits" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} /></div>
            </div>
          </div>

          <div className="form-section">
            <h3>Skills and roles</h3>
            <p className="muted">These are used for the match score.</p>
            <label>Technical skills</label>
            <SkillInput value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
            <label>Preferred roles</label>
            <ChipSelect options={ROLES} value={form.roles} onChange={(roles) => setForm({ ...form, roles })} />
            <label>Hackathon domains</label>
            <ChipSelect options={DOMAINS} value={form.domains} onChange={(domains) => setForm({ ...form, domains })} />
            <label>Experience level</label>
            <Segmented options={LEVELS.map((l) => ({ value: l, label: l }))} value={form.experience} onChange={(experience) => setForm({ ...form, experience })} />
          </div>

          <div className="form-section">
            <h3>Links</h3>
            <div className="form-grid">
              <div><label>GitHub</label><input name="github" value={form.github} onChange={change} placeholder="https://github.com/…" /></div>
              <div><label>LinkedIn</label><input name="linkedin" value={form.linkedin} onChange={change} placeholder="https://linkedin.com/in/…" /></div>
            </div>
          </div>

          <div className="form-section">
            <label className="switch-row">
              <span>
                Available to join a team
                <span className="muted" style={{ display: "block" }}>Turn off when you already have a team</span>
              </span>
              <input type="checkbox" className="switch" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} />
            </label>
          </div>

          <div className="form-actions">
            <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
