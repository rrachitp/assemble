import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Search, Ban, CircleCheck } from "lucide-react";
import api, { errMsg } from "../api";
import { Avatar, Segmented } from "../components/ui";
import { useConfirm, useToast } from "../components/Feedback";
import { fmtDate } from "../utils";
import { RatingBadge } from "../components/Rating";

export default function AdminUsers() {
  const { users, reload } = useOutletContext();
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [show, setShow] = useState("all");

  const list = users.filter((u) =>
    (show === "all" || (show === "blocked" ? u.blocked : !u.blocked)) &&
    (u.name + " " + u.email + " " + (u.college || "")).toLowerCase().includes(q.toLowerCase())
  );

  const toggleBlock = async (u) => {
    if (!u.blocked) {
      const ok = await confirm({
        title: `Block ${u.name}?`,
        body: "They will be signed out straight away and will not be able to sign in. Their teams and requests are kept. You can unblock them later.",
        confirmText: "Block", danger: true,
      });
      if (!ok) return;
    }
    try {
      await api.put("/users/admin/" + u._id + "/block");
      toast(u.blocked ? u.name + " unblocked" : u.name + " blocked");
      reload();
    } catch (err) { toast(errMsg(err), "error"); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Users</h1><p className="muted">{users.length} accounts · {users.filter((u) => u.blocked).length} blocked</p></div>
      </div>

      <div className="toolbar">
        <div className="search"><Search /><input placeholder="Search name, email or college" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Segmented value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "active", label: "Active" }, { value: "blocked", label: "Blocked" }]} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>User</th><th>Roles</th><th>Rating</th><th>Joined</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u._id}>
                <td>
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    <Avatar name={u.name} size={30} />
                    <div style={{ minWidth: 0 }}>
                      <div>{u.name} {u.role === "admin" && <span className="badge plain">admin</span>}</div>
                      <div className="mono-id">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="muted">{u.roles?.join(", ") || "–"}</td>
                <td>{u.role === "admin" ? "–" : <RatingBadge rating={u.rating} />}</td>
                <td className="mono-id">{fmtDate(u.createdAt)}</td>
                <td>
                  <span className={"badge " + (u.blocked ? "red" : "green")}><span className="dot" />{u.blocked ? "Blocked" : "Active"}</span>
                </td>
                <td className="actions">
                  {u.role !== "admin" && (
                    <button className={"btn small " + (u.blocked ? "tonal" : "danger-text")} onClick={() => toggleBlock(u)}>
                      {u.blocked ? <><CircleCheck />Unblock</> : <><Ban />Block</>}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="6" className="muted" style={{ textAlign: "center", padding: 24 }}>No users match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
