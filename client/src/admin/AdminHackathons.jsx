import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import api, { errMsg } from "../api";
import { Segmented } from "../components/ui";
import { Modal, useConfirm, useToast } from "../components/Feedback";
import HackathonForm from "../components/HackathonForm";
import { fmtDate, STATUS_TONE } from "../utils";

export default function AdminHackathons() {
  const { hackathons, reload } = useOutletContext();
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");
  const [editing, setEditing] = useState(null);

  const list = hackathons.filter((h) =>
    (show === "all" || h.status === show) && (h.name + " " + (h.domain || "")).toLowerCase().includes(q.toLowerCase())
  );

  const remove = async (h) => {
    const ok = await confirm({ title: `Delete ${h.name}?`, body: "Teams linked to this hackathon will stay but show it as removed.", confirmText: "Delete", danger: true });
    if (!ok) return;
    try { await api.delete("/hackathons/" + h._id); toast("Hackathon deleted"); reload(); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Hackathons</h1><p className="muted">Admins can edit or delete any hackathon.</p></div>
        <button className="btn" onClick={() => setEditing({})}><Plus />New hackathon</button>
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search name or domain" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Segmented value={show} onChange={setShow} options={[
          { value: "all", label: "All" }, { value: "upcoming", label: "Upcoming" }, { value: "ongoing", label: "Ongoing" }, { value: "completed", label: "Done" },
        ]} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Domain</th><th>Mode</th><th>Deadline</th><th>Dates</th><th className="num">Team</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((h) => (
              <tr key={h._id}>
                <td>{h.name}{h.prize && <div className="mono-id">{h.prize}</div>}</td>
                <td className="muted">{h.domain}</td>
                <td className="muted">{h.mode}</td>
                <td className="mono-id">{fmtDate(h.deadline)}</td>
                <td className="mono-id">{fmtDate(h.startDate)} → {fmtDate(h.endDate)}</td>
                <td className="num">{h.minTeam}–{h.maxTeam}</td>
                <td><span className={"badge " + STATUS_TONE[h.status]} style={{ textTransform: "capitalize" }}>{h.status}</span></td>
                <td className="actions">
                  <button className="icon-btn small" title="Edit" onClick={() => setEditing(h)}><Pencil /></button>
                  <button className="icon-btn small danger" title="Delete" onClick={() => remove(h)}><Trash2 /></button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="8" className="muted" style={{ textAlign: "center", padding: 24 }}>No hackathons match.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} wide onClose={() => setEditing(null)} title={editing?._id ? "Edit hackathon" : "New hackathon"}>
        {editing && (
          <HackathonForm initial={editing._id ? editing : null} onCancel={() => setEditing(null)}
            onSaved={(msg) => { setEditing(null); toast(msg); reload(); }} />
        )}
      </Modal>
    </div>
  );
}
