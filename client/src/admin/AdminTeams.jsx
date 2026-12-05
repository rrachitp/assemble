import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Search, Trash2, ExternalLink, Lock } from "lucide-react";
import api, { errMsg } from "../api";
import { Segmented } from "../components/ui";
import { useConfirm, useToast } from "../components/Feedback";
import { READY_TONE } from "../utils";

export default function AdminTeams() {
  const { teams, reload } = useOutletContext();
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");

  const list = teams.filter((t) =>
    (show === "all" || t.status === show) &&
    (t.name + " " + (t.hackathon?.name || "") + " " + (t.leader?.name || "")).toLowerCase().includes(q.toLowerCase())
  );

  const deleteTeam = async (t) => {
    const ok = await confirm({
      title: `Remove ${t.name}?`,
      body: `The team, its ${t.memberCount} member link(s) and all its join requests will be deleted. This cannot be undone.`,
      confirmText: "Remove team", danger: true,
    });
    if (!ok) return;
    try { await api.delete("/teams/" + t._id); toast(t.name + " removed"); reload(); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Teams</h1><p className="muted">Includes private teams that students cannot see.</p></div>
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search team, hackathon or leader" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Segmented value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "Open", label: "Open" }, { value: "Full", label: "Full" }]} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Team</th><th>Hackathon</th><th>Leader</th><th className="num">Members</th><th>Readiness</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t._id}>
                <td>{t.name} {!t.isPublic && <Lock size={12} style={{ display: "inline", verticalAlign: -1, color: "var(--on-surface-variant)" }} />}</td>
                <td className="muted">{t.hackathon?.name || "–"}</td>
                <td>{t.leader?.name}</td>
                <td className="num">{t.memberCount}/{t.maxSize}</td>
                <td><span className={"badge " + READY_TONE[t.readiness.status]}>{t.readiness.status} · {t.readiness.percent}%</span></td>
                <td><span className={"badge " + (t.ended ? "plain" : t.status === "Open" ? "green" : "yellow")}>{t.ended ? "Ended" : t.status}</span></td>
                <td className="actions">
                  <Link className="icon-btn small" to={"/teams/" + t._id} title="Open team page"><ExternalLink /></Link>
                  <button className="icon-btn small danger" title="Remove team" onClick={() => deleteTeam(t)}><Trash2 /></button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="7" className="muted" style={{ textAlign: "center", padding: 24 }}>No teams match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
