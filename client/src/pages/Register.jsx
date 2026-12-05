import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Feedback";
import { errMsg } from "../api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", password: "", college: "", courseYear: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const err = {};
    if (!form.name.trim()) err.name = "Name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Enter a valid email";
    if (form.password.length < 6) err.password = "Password must be at least 6 characters";
    return err;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    setErrors(err);
    if (Object.keys(err).length > 0) return;
    setBusy(true);
    try {
      await register(form);
      toast("Account created. Now add your skills so others can find you.");
      navigate("/profile");
    } catch (error) {
      setServerError(errMsg(error));
    } finally { setBusy(false); }
  };

  return (
    <div className="form">
      <form className="card" style={{ padding: 28 }} onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        <p className="muted" style={{ marginBottom: 8 }}>It takes a minute. You can fill in skills later.</p>
        {serverError && <div className="alert"><AlertCircle />{serverError}</div>}
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" value={form.name} onChange={change} />
        {errors.name && <div className="error">{errors.name}</div>}
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" value={form.email} onChange={change} />
        {errors.email && <div className="error">{errors.email}</div>}
        <label htmlFor="password">Password</label>
        <input id="password" type="password" name="password" value={form.password} onChange={change} />
        {errors.password ? <div className="error">{errors.password}</div> : <div className="field-hint">At least 6 characters</div>}
        <div className="form-grid">
          <div><label htmlFor="college">College</label><input id="college" name="college" value={form.college} onChange={change} /></div>
          <div><label htmlFor="courseYear">Course / year</label><input id="courseYear" name="courseYear" placeholder="e.g. MCA 1" value={form.courseYear} onChange={change} /></div>
        </div>
        <button className="btn block" style={{ marginTop: 22 }} disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        <p className="muted" style={{ marginTop: 14, textAlign: "center" }}>Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
