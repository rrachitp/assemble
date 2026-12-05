import { Link, useOutletContext } from "react-router-dom";
import { Users, Ban, UsersRound, Trophy, ChevronRight, Star } from "lucide-react";
import { Avatar } from "../components/ui";
import { countdown, fmtDate, READY_TONE } from "../utils";

export default function AdminOverview() {
  const { users, teams: allTeams, hackathons, reviews } = useOutletContext();
  const teams = allTeams.filter((t) => !t.ended);
  const students = users.filter((u) => u.role !== "admin");
  const blocked = users.filter((u) => u.blocked).length;
  const open = teams.filter((t) => t.status === "Open").length;
  const byStatus = ["upcoming", "ongoing", "completed"].map((s) => ({ s, n: hackathons.filter((h) => h.status === s).length }));
  const byReady = ["Ready", "Almost Ready", "Not Ready"].map((s) => ({ s, n: teams.filter((t) => t.readiness.status === s).length }));
  const colors = { upcoming: "var(--success)", ongoing: "var(--warning)", completed: "var(--outline)", Ready: "var(--success)", "Almost Ready": "var(--warning)", "Not Ready": "var(--error)" };

  const tiles = [
    { icon: Users, label: "Students", num: students.length, sub: `${students.filter((u) => u.available).length} available` },
    { icon: Ban, label: "Blocked", num: blocked, sub: blocked ? "cannot sign in" : "none" },
    { icon: UsersRound, label: "Active teams", num: teams.length, sub: `${open} open · ${teams.length - open} full · ${allTeams.length - teams.length} past` },
    { icon: Trophy, label: "Hackathons", num: hackathons.length, sub: `${byStatus[0].n} upcoming` },
    { icon: Star, label: "Reviews", num: reviews.length, sub: `${reviews.filter((r) => r.hidden).length} hidden · ${reviews.filter((r) => r.rating <= 2).length} low` },
  ];

  // teams whose hackathon closes within 7 days but which are not ready yet
  const atRisk = teams.filter((t) => {
    const c = countdown(t.hackathon?.deadline);
    return t.readiness.status !== "Ready" && (c.tone === "red" || c.tone === "yellow");
  });

  const Breakdown = ({ title, rows, total }) => (
    <div className="card">
      <div className="row space"><h3>{title}</h3><span className="mono-id">{total} total</span></div>
      <div className="stack-bar">
        {rows.map((r) => r.n > 0 && <span key={r.s} style={{ width: (r.n / Math.max(total, 1)) * 100 + "%", background: colors[r.s] }} />)}
      </div>
      <div className="legend">
        {rows.map((r) => <span key={r.s}><i style={{ background: colors[r.s] }} /><span style={{ textTransform: "capitalize" }}>{r.s}</span> <b className="mono">{r.n}</b></span>)}
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-head">
        <div><h1>Overview</h1><p className="muted">Live counts from the database.</p></div>
      </div>

      <div className="grid tight">
        {tiles.map((t) => (
          <div key={t.label} className="card stat-tile">
            <div className="muted"><t.icon />{t.label}</div>
            <div className="num">{t.num}</div>
            <div className="muted" style={{ fontSize: 12 }}>{t.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ marginTop: 16 }}>
        <Breakdown title="Hackathons by status" rows={byStatus} total={hackathons.length} />
        <Breakdown title="Readiness of active teams" rows={byReady} total={teams.length} />
      </div>

      <div className="grid" style={{ marginTop: 16, gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))" }}>
        <div>
          <div className="section-title" style={{ marginTop: 8 }}>
            <h2 style={{ fontSize: 15 }}>Newest accounts</h2>
            <Link to="/admin/users" className="btn text small">All users <ChevronRight /></Link>
          </div>
          <div className="table-wrap">
            <table>
              <tbody>
                {users.slice(0, 6).map((u) => (
                  <tr key={u._id}>
                    <td><div className="row" style={{ flexWrap: "nowrap" }}><Avatar name={u.name} size={26} /><span>{u.name}</span></div></td>
                    <td className="muted">{u.email}</td>
                    <td className="num muted">{fmtDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="section-title" style={{ marginTop: 8 }}>
            <h2 style={{ fontSize: 15 }}>Teams close to deadline, not ready</h2>
            <Link to="/admin/teams" className="btn text small">All teams <ChevronRight /></Link>
          </div>
          <div className="table-wrap">
            {atRisk.length === 0 ? <p className="muted" style={{ padding: 16 }}>No teams at risk right now.</p> : (
              <table>
                <tbody>
                  {atRisk.map((t) => (
                    <tr key={t._id}>
                      <td>{t.name}<div className="mono-id">{t.hackathon?.name}</div></td>
                      <td><span className={"badge " + READY_TONE[t.readiness.status]}>{t.readiness.percent}%</span></td>
                      <td className="muted">{countdown(t.hackathon?.deadline).text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
