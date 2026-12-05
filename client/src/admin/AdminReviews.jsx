import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Search, EyeOff, Eye } from "lucide-react";
import api, { errMsg } from "../api";
import { Segmented } from "../components/ui";
import { Stars } from "../components/Rating";
import { useConfirm, useToast } from "../components/Feedback";
import { fmtDate } from "../utils";

export default function AdminReviews() {
  const { reviews, reload } = useOutletContext();
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");

  const list = reviews.filter((r) =>
    (show === "all" || (show === "hidden" ? r.hidden : show === "low" ? r.rating <= 2 && !r.hidden : !r.hidden)) &&
    [r.reviewer?.name, r.reviewee?.name, r.team?.name, r.comment].join(" ").toLowerCase().includes(q.toLowerCase())
  );

  const toggle = async (r) => {
    if (!r.hidden) {
      const ok = await confirm({ title: "Hide this review?", body: "It stops counting towards " + r.reviewee?.name + "'s rating and is no longer shown. You can show it again later.", confirmText: "Hide", danger: true });
      if (!ok) return;
    }
    try { await api.put(`/reviews/admin/${r._id}/hide`); toast(r.hidden ? "Review shown again" : "Review hidden"); reload(); }
    catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Reviews</h1><p className="muted">{reviews.length} reviews · {reviews.filter((r) => r.hidden).length} hidden. Students see reviews without the reviewer's name.</p></div>
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search name, team or text" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Segmented value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "visible", label: "Visible" }, { value: "low", label: "1–2 stars" }, { value: "hidden", label: "Hidden" }]} />
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Rating</th><th>For</th><th>From</th><th>Team</th><th>Review</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r._id} style={r.hidden ? { opacity: 0.55 } : undefined}>
                <td><Stars value={r.rating} size={14} /></td>
                <td>{r.reviewee?.name}</td>
                <td className="muted">{r.reviewer?.name}</td>
                <td>{r.team?.name || "–"}<div className="mono-id">{r.hackathon?.name}</div></td>
                <td style={{ maxWidth: 320 }}>{r.comment || <span className="muted">No text</span>}</td>
                <td className="mono-id">{fmtDate(r.createdAt)}</td>
                <td className="actions">
                  <button className={"btn small " + (r.hidden ? "tonal" : "danger-text")} onClick={() => toggle(r)}>
                    {r.hidden ? <><Eye />Show</> : <><EyeOff />Hide</>}
                  </button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="7" className="muted" style={{ textAlign: "center", padding: 24 }}>No reviews match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
