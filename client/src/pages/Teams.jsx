import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Search, UsersRound } from "lucide-react";
import api, { ROLES } from "../api";
import TeamCard from "../components/TeamCard";
import { Empty } from "../components/ui";

export default function Teams() {
  const [params] = useSearchParams();
  const [teams, setTeams] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", hackathon: params.get("hackathon") || "", role: "", skill: "", status: "active" });

  useEffect(() => { api.get("/hackathons").then((res) => setHackathons(res.data)).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/teams", { params: filters })
      .then((res) => setTeams(res.data))
      .catch(() => setTeams([]))
      .finally(() => setLoading(false));
  }, [filters]);

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Teams</h1>
          <p className="muted">Open teams are looking for people. The readiness bar shows what each one still needs.</p>
        </div>
        <Link to={"/teams/new" + (filters.hackathon ? "?hackathon=" + filters.hackathon : "")} className="btn"><Plus /> Create team</Link>
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input name="q" placeholder="Search team name" value={filters.q} onChange={change} /></div>
        <select name="hackathon" value={filters.hackathon} onChange={change}>
          <option value="">All hackathons</option>{hackathons.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
        </select>
        <select name="role" value={filters.role} onChange={change}>
          <option value="">Any needed role</option>{ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <input name="skill" placeholder="Required skill" value={filters.skill} onChange={change} />
      </div>
      <div className="filter-chips">
        {[["active", "Current"], ["open", "Open"], ["full", "Full"], ["past", "Past"]].map(([v, l]) => (
          <button key={l} className={"chip" + (filters.status === v ? " on" : "")} onClick={() => setFilters({ ...filters, status: v })}>{l}</button>
        ))}
      </div>

      {loading ? <div className="grid"><div className="skeleton" /><div className="skeleton" /></div>
        : teams.length === 0 ? (
          <Empty icon={UsersRound} title="No teams found" action={<Link to="/teams/new" className="btn tonal">Create the first one</Link>}>
            Nobody has made a team that fits these filters yet.
          </Empty>
        ) : (
          <div className="grid">{teams.map((t) => <TeamCard key={t._id} team={t} />)}</div>
        )}
    </div>
  );
}
