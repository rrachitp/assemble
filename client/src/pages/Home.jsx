import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, Percent, UsersRound, Gauge } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const STEPS = [
  { icon: UserRound, title: "Create a profile", text: "Add your skills, preferred roles and the domains you like." },
  { icon: Percent, title: "See your matches", text: "Other students are ranked by a match score, with the reasons shown." },
  { icon: UsersRound, title: "Build a team", text: "Start a team for a hackathon, invite people or ask to join one." },
  { icon: Gauge, title: "Track readiness", text: "See which roles and skills your team is still missing." },
];

export default function Home() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/stats").then((res) => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div>
      <section className="hero">
        <span className="badge">For student hackathon teams</span>
        <h1>Find the right people for your next hackathon.</h1>
        <p className="lead">
          Assemble lists upcoming hackathons, matches you with students whose skills complement yours,
          and shows how ready your team is before the deadline.
        </p>
        <div className="row">
          {user ? (
            <>
              <Link to="/teammates" className="btn">Find teammates</Link>
              <Link to="/dashboard" className="btn outline">Go to dashboard</Link>
            </>
          ) : (
            <>
              <Link to="/register" className="btn">Create an account</Link>
              <Link to="/hackathons" className="btn outline">Browse hackathons</Link>
            </>
          )}
        </div>
      </section>

      {stats && (
        <div className="figures">
          <div><b>{stats.users}</b><span className="muted">Registered students</span></div>
          <div><b>{stats.teams}</b><span className="muted">Teams formed</span></div>
          <div><b>{stats.hackathons}</b><span className="muted">Hackathons listed</span></div>
        </div>
      )}

      <h2 style={{ marginTop: 40 }}>How it works</h2>
      <div className="steps">
        {STEPS.map((s, i) => (
          <div key={s.title} className="card">
            <div className="feature-icon"><s.icon /></div>
            <span className="step-num">0{i + 1}</span>
            <h3>{s.title}</h3>
            <p className="muted" style={{ marginTop: 4 }}>{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
