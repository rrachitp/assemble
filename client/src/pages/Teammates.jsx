import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, UserSearch } from "lucide-react";
import api, { ROLES, DOMAINS, LEVELS } from "../api";
import UserCard from "../components/UserCard";
import { Empty } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function Teammates() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const teamId = params.get("team") || "";
  const [users, setUsers] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", skill: "", role: "", college: "", experience: "", domain: "", available: "" });

  useEffect(() => {
    api.get("/teams/mine").then((res) => setMyTeams(res.data.filter((t) => !t.ended))).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/users", { params: { ...filters, team: teamId || undefined } })
      .then((res) => setUsers(res.data))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [filters, teamId]);

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const leading = myTeams.filter((t) => t.leader?._id === user._id && t.status === "Open");
  const selected = myTeams.find((t) => t._id === teamId);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Find teammates</h1>
          <p className="muted">Best matches first. Score: skills 40, role 20, domains 20, experience 10, availability 10.</p>
        </div>
      </div>

      {myTeams.length > 0 && (
        <div className="matching-for">
          <b>Matching for</b>
          <select value={teamId} onChange={(e) => setParams(e.target.value ? { team: e.target.value } : {})}>
            <option value="">Me (my own profile)</option>
            {myTeams.map((t) => <option key={t._id} value={t._id}>Team {t.name}</option>)}
          </select>
          <span style={{ fontSize: 13 }}>
            {selected
              ? (selected.readiness.missingRoles.length || selected.readiness.missingSkills.length
                ? "Ranked by who fills this team's open positions and missing skills."
                : "This team has every position and skill covered.")
              : "Ranked by shared skills and roles different from yours."}
          </span>
        </div>
      )}

      <div className="toolbar">
        <div className="search"><Search /><input name="q" placeholder="Search by name" value={filters.q} onChange={change} /></div>
        <input name="skill" placeholder="Skill, e.g. React" value={filters.skill} onChange={change} />
        <input name="college" placeholder="College" value={filters.college} onChange={change} />
        <select name="role" value={filters.role} onChange={change}>
          <option value="">Any role</option>{ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select name="experience" value={filters.experience} onChange={change}>
          <option value="">Any experience</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select name="domain" value={filters.domain} onChange={change}>
          <option value="">Any domain</option>{DOMAINS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <div className="filter-chips">
        <button className={"chip" + (filters.available === "" ? " on" : "")} onClick={() => setFilters({ ...filters, available: "" })}>Everyone</button>
        <button className={"chip" + (filters.available === "true" ? " on" : "")} onClick={() => setFilters({ ...filters, available: "true" })}>Available only</button>
      </div>

      {loading ? <div className="grid"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
        : users.length === 0 ? <Empty icon={UserSearch} title="No one matches these filters">Try removing a filter or two.</Empty> : (
        <div className="grid">{users.map((u) => <UserCard key={u._id} u={u} myTeams={leading} teamId={selected?.leader?._id === user._id ? teamId : undefined} />)}</div>
      )}
    </div>
  );
}
