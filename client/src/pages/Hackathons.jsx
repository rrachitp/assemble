import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, Pencil, Trash2, ExternalLink, Globe, MapPin, Users, Award, CalendarDays, Trophy } from "lucide-react";
import api, { errMsg, DOMAINS } from "../api";
import { useAuth } from "../context/AuthContext";
import { Modal, useConfirm, useToast } from "../components/Feedback";
import HackathonForm from "../components/HackathonForm";
import { Empty } from "../components/ui";
import { countdown, fmtShort, STATUS_TONE, hostOf } from "../utils";

const STATUSES = [
  { value: "", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
];

export default function Hackathons() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user?.role === "admin";
  const canManage = (h) => isAdmin || (user && h.createdBy === user._id);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", domain: "", mode: "", status: "" });
  const [editing, setEditing] = useState(null);

  useEffect(() => { load(); }, [filters]);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get("/hackathons", { params: filters });
      setList(data);
    } catch (err) { toast(errMsg(err), "error"); }
    setLoading(false);
  }

  const setFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const remove = async (h) => {
    const ok = await confirm({ title: "Delete hackathon?", body: `"${h.name}" will be removed for everyone.`, confirmText: "Delete", danger: true });
    if (!ok) return;
    try { await api.delete("/hackathons/" + h._id); toast("Hackathon deleted"); load(); } catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Hackathons</h1>
          <p className="muted">Status is worked out from the dates, so it is always current.</p>
        </div>
        {user && <button className="btn" onClick={() => setEditing({})}><Plus /> Add hackathon</button>}
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input name="q" placeholder="Search hackathons" value={filters.q} onChange={setFilter} /></div>
        <select name="domain" value={filters.domain} onChange={setFilter}>
          <option value="">All domains</option>{DOMAINS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select name="mode" value={filters.mode} onChange={setFilter}>
          <option value="">Online and offline</option><option>Online</option><option>Offline</option>
        </select>
      </div>
      <div className="filter-chips">
        {STATUSES.map((s) => (
          <button key={s.value} className={"chip" + (filters.status === s.value ? " on" : "")} onClick={() => setFilters({ ...filters, status: s.value })}>
            {s.label}
          </button>
        ))}
      </div>

      {loading ? <div className="skeleton" /> : list.length === 0 ? (
        <Empty icon={Trophy} title="No hackathons found">Try a different search or filter.</Empty>
      ) : (
        <div className="list">
          {list.map((h) => {
            const start = h.startDate ? new Date(h.startDate) : null;
            const c = countdown(h.deadline);
            return (
              <div key={h._id} className="list-row top">
                <div className="date-block" title="Start date">
                  <div className="m">{start ? start.toLocaleString("en-GB", { month: "short" }) : "–"}</div>
                  <div className="d">{start ? start.getDate() : "–"}</div>
                </div>
                <div className="grow">
                  <div className="row" style={{ gap: 8 }}>
                    <h3><Link to={"/hackathons/" + h._id} className="plain-link">{h.name}</Link></h3>
                    <span className={"badge " + STATUS_TONE[h.status]} style={{ margin: 0, textTransform: "capitalize" }}>{h.status}</span>
                  </div>
                  {h.description && <p className="muted" style={{ marginTop: 2 }}>{h.description}</p>}
                  <div className="hk-meta">
                    <span><span className="badge plain" style={{ margin: 0 }}>{h.domain}</span></span>
                    <span>{h.mode === "Online" ? <Globe /> : <MapPin />}{h.mode}</span>
                    <span><CalendarDays />{fmtShort(h.startDate)} – {fmtShort(h.endDate)}</span>
                    <span><Users />{h.minTeam}–{h.maxTeam} people</span>
                    {h.prize && <span><Award />{h.prize}</span>}
                  </div>
                </div>
                <div className="status-col">
                  {h.registrationOpen !== false && h.status !== "completed" && <span className={"badge " + c.tone} style={{ margin: 0 }}>{c.text}</span>}
                  <div className="row-actions">
                    <Link className="btn tonal small" to={"/hackathons/" + h._id}>Details</Link>
                    {h.link && <a className="btn outline small" href={h.link} target="_blank" rel="noreferrer" title={"Opens " + hostOf(h.link)}>Register <ExternalLink /></a>}
                    {canManage(h) && <button className="icon-btn small" title="Edit" onClick={() => setEditing(h)}><Pencil /></button>}
                    {canManage(h) && <button className="icon-btn small danger" title="Delete" onClick={() => remove(h)}><Trash2 /></button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} wide onClose={() => setEditing(null)} title={editing?._id ? "Edit hackathon" : "Add a hackathon"}>
        {editing && (
          <HackathonForm initial={editing._id ? editing : null} onCancel={() => setEditing(null)}
            onSaved={(msg) => { setEditing(null); toast(msg); load(); }} />
        )}
      </Modal>
    </div>
  );
}
