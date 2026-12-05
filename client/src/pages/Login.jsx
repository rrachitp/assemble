import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { AlertCircle, Info } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../api";

// Shown only when VITE_DEMO_LOGINS=true (after `npm run seed:demo`); all fictional, password demo1234
const DEMO = import.meta.env.VITE_DEMO_LOGINS === "true" ? [
  { label: "Omar Siddiqui", hint: "Leader of a finished team: rate teammates", email: "omar.siddiqui@example.com" },
  { label: "Arnav Kulkarni", hint: "Leader of a current team: has a join request", email: "arnav.kulkarni@example.com" },
  { label: "Kunal Bhatt", hint: "Team member with reviews", email: "kunal.bhatt@example.com" },
  { label: "Jai Sood", hint: "New student: has an invite, can send requests", email: "jai.sood@example.com" },
  { label: "Demo Admin", hint: "Admin console", email: "admin@example.com" },
].map((d) => ({ ...d, password: "demo1234" })) : [];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reason = params.get("reason");
  const notice = reason === "blocked" ? "Your account has been blocked by an admin."
    : reason === "expired" ? "Your session expired. Please sign in again." : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setError("Email and password are required");
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      navigate(u.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(errMsg(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="form">
      <form className="card" style={{ padding: 28 }} onSubmit={handleSubmit}>
        <h1>Sign in</h1>
        <p className="muted" style={{ marginBottom: 12 }}>Welcome back to Assemble.</p>
        {notice && !error && <div className="alert info"><Info />{notice}</div>}
        {error && <div className="alert"><AlertCircle />{error}</div>}
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button className="btn block" style={{ marginTop: 22 }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="muted" style={{ marginTop: 14, textAlign: "center" }}>New here? <Link to="/register">Create an account</Link></p>
      </form>

      {DEMO.length > 0 && <div className="card flat" style={{ marginTop: 12 }}>
        <div className="label" style={{ marginBottom: 4 }}>Demo accounts</div>
        <p className="muted" style={{ marginBottom: 8 }}>Click one to fill in the form, then sign in.</p>
        <div className="demo-list">
          {DEMO.map((d) => (
            <button key={d.email} type="button" className={"demo-item" + (form.email === d.email ? " on" : "")}
              onClick={() => { setForm({ email: d.email, password: d.password }); setError(""); }}>
              <b>{d.label}</b><span>{d.hint}</span>
            </button>
          ))}
        </div>
      </div>}
    </div>
  );
}
