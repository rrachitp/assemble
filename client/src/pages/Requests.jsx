import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, MailOpen, Send } from "lucide-react";
import api, { errMsg } from "../api";
import { Avatar, Empty } from "../components/ui";
import { useConfirm, useToast } from "../components/Feedback";
import { fmtShort } from "../utils";
import { RatingBadge } from "../components/Rating";

const STATUS = { pending: "yellow", accepted: "green", rejected: "red", cancelled: "plain" };

function Status({ s }) {
  return <span className={"badge " + STATUS[s]} style={{ margin: 0, textTransform: "capitalize" }}>{s === "rejected" ? "declined" : s}</span>;
}

export default function Requests() {
  const toast = useToast();
  const confirm = useConfirm();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("invites");

  useEffect(() => { load(); }, []);

  async function load() {
    const [a, b, c, d] = await Promise.all([api.get("/requests/mine"), api.get("/requests/received"), api.get("/requests/invites"), api.get("/requests/invites-sent")]);
    setData({ sent: a.data, received: b.data, invites: c.data, sentInvites: d.data });
  }

  const MESSAGES = {
    accept: "Request accepted. They are now in your team.", reject: "Request declined",
    cancel: "Request cancelled", "accept-invite": "You joined the team", "decline-invite": "Invitation declined",
    "cancel-invite": "Invitation cancelled",
  };
  const act = async (id, action) => {
    if (action === "reject" || action === "decline-invite") {
      const ok = await confirm({ title: action === "reject" ? "Decline this request?" : "Decline this invitation?", confirmText: "Decline", danger: true });
      if (!ok) return;
    }
    try {
      await api.put("/requests/" + id + "/" + action);
      toast(MESSAGES[action]);
      load();
    } catch (err) { toast(errMsg(err), "error"); }
  };

  if (!data) return <div className="skeleton" />;

  const pending = (list) => list.filter((r) => r.status === "pending").length;
  const tabs = [
    { id: "invites", label: "Invitations for me", count: pending(data.invites), hot: true },
    { id: "received", label: "Requests to my teams", count: pending(data.received), hot: true },
    { id: "sent", label: "Sent by me", count: pending(data.sent) + pending(data.sentInvites) },
  ];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Requests</h1>
          <p className="muted">Invitations you received, people asking to join your teams, and what you have sent.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={"tab" + (tab === t.id ? " on" : "")} onClick={() => setTab(t.id)}>
            {t.label}
            {t.count > 0 && <span className={"count" + (t.hot ? " hot" : "")}>{t.count}</span>}
          </button>
        ))}
      </div>

      {tab === "invites" && (data.invites.length === 0 ? (
        <Empty icon={MailOpen} title="No invitations yet">When a team leader invites you, it will appear here.</Empty>
      ) : (
        <div className="list">
          {data.invites.map((r) => (
            <div key={r._id} className="list-row top">
              <Avatar name={r.invitedBy?.name || "?"} size={40} />
              <div className="grow">
                <div><Link to={"/users/" + r.invitedBy?._id} className="plain-link"><b>{r.invitedBy?.name}</b></Link> invited you to <b>{r.team?.name || "a deleted team"}</b>{r.role ? <> as <b>{r.role}</b></> : null}</div>
                {r.message && <p className="muted" style={{ marginTop: 4 }}>"{r.message}"</p>}
                <div className="row" style={{ marginTop: 4, gap: 10 }}>
                  <span className="muted">Leader's rating:</span><RatingBadge rating={r.rating} showCompleted />
                  <span className="muted" style={{ fontSize: 12 }}>· {fmtShort(r.createdAt)}</span>
                </div>
              </div>
              {r.status === "pending" ? (
                <div className="row-actions">
                  <button className="btn text small" onClick={() => act(r._id, "decline-invite")}>Decline</button>
                  <button className="btn small" onClick={() => act(r._id, "accept-invite")}>Accept</button>
                </div>
              ) : <Status s={r.status} />}
            </div>
          ))}
        </div>
      ))}

      {tab === "received" && (data.received.length === 0 ? (
        <Empty icon={Inbox} title="No requests yet">When someone asks to join a team you lead, it will appear here.</Empty>
      ) : (
        <div className="list">
          {data.received.map((r) => (
            <div key={r._id} className="list-row top">
              <Avatar name={r.user.name} size={40} />
              <div className="grow">
                <div><Link to={"/users/" + r.user._id} className="plain-link"><b>{r.user.name}</b></Link> wants to join <b>{r.team.name}</b> as <b>{r.role}</b></div>
                <div className="row" style={{ gap: 10 }}>
                  {r.user.college && <span className="muted">{r.user.college}</span>}
                  <RatingBadge rating={r.rating} showCompleted />
                </div>
                {r.message && <p className="muted" style={{ marginTop: 4 }}>"{r.message}"</p>}
                <div className="chips" style={{ marginTop: 6 }}>{r.user.skills.map((s) => <span key={s} className="badge outline">{s}</span>)}</div>
              </div>
              {r.status === "pending" ? (
                <div className="row-actions">
                  <button className="btn text small" onClick={() => act(r._id, "reject")}>Decline</button>
                  <button className="btn small" onClick={() => act(r._id, "accept")}>Accept</button>
                </div>
              ) : <Status s={r.status} />}
            </div>
          ))}
        </div>
      ))}

      {tab === "sent" && (
        <>
          <h2 style={{ marginTop: 0 }}>Join requests</h2>
          {data.sent.length === 0 ? (
            <Empty icon={Send} action={<Link to="/teams" className="btn tonal">Browse teams</Link>}>You have not asked to join any team.</Empty>
          ) : (
            <div className="list">
              {data.sent.map((r) => (
                <div key={r._id} className="list-row">
                  <div className="grow">
                    <h3>{r.team?.name || "Deleted team"}</h3>
                    <div className="muted">As {r.role} · {fmtShort(r.createdAt)}</div>
                  </div>
                  <Status s={r.status} />
                  {r.status === "pending" && <button className="btn text small" onClick={() => act(r._id, "cancel")}>Cancel</button>}
                </div>
              ))}
            </div>
          )}

          <h2>Invitations I sent</h2>
          {data.sentInvites.length === 0 ? (
            <Empty icon={Send} action={<Link to="/teammates" className="btn tonal">Find teammates</Link>}>Use Invite on the Find teammates page.</Empty>
          ) : (
            <div className="list">
              {data.sentInvites.map((r) => (
                <div key={r._id} className="list-row">
                  <Avatar name={r.user?.name || "?"} size={36} />
                  <div className="grow">
                    <h3>{r.user?.name}</h3>
                    <div className="muted">To {r.team?.name || "a deleted team"}{r.role ? " as " + r.role : ""} · {fmtShort(r.createdAt)}</div>
                  </div>
                  <Status s={r.status} />
                  {r.status === "pending" && <button className="btn text small" onClick={() => act(r._id, "cancel-invite")}>Cancel</button>}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
