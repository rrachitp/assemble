import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trophy, UsersRound, Send, Inbox, CalendarClock, ChevronRight, Star } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import TeamCard from "../components/TeamCard";
import { Avatar, Empty, ProgressRing } from "../components/ui";
import { RateDialog } from "../components/Rating";
import { countdown, fmtShort, greeting, profileCompletion } from "../utils";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [pending, setPending] = useState([]);
  const [rating, setRating] = useState(null);

  const loadPending = () => api.get("/reviews/pending").then((r) => setPending(r.data)).catch(() => {});

  useEffect(() => {
    Promise.all([api.get("/hackathons"), api.get("/hackathons/recommended"), api.get("/teams/mine"), api.get("/requests/mine"), api.get("/requests/received"), api.get("/requests/invites")]).then(
      ([h, rec, t, s, r, i]) => setData({ hackathons: h.data, recommended: rec.data, teams: t.data, sent: s.data, received: r.data, invites: i.data })
    ).catch(() => setData({ hackathons: [], recommended: [], teams: [], sent: [], received: [], invites: [] }));
    loadPending();
  }, []);

  const { percent, missing } = profileCompletion(user);

  if (!data) return <div className="skeleton-list"><div className="skeleton" /><div className="skeleton" /></div>;

  const pendingSent = data.sent.filter((r) => r.status === "pending").length;
  const activeTeams = data.teams.filter((t) => !t.ended);
  const pastTeams = data.teams.filter((t) => t.ended);
  const toReview = data.received.filter((r) => r.status === "pending").length + data.invites.filter((r) => r.status === "pending").length;

  const tiles = [
    { icon: Trophy, num: data.hackathons.filter((h) => h.registrationOpen).length, label: "Open for registration", to: "/hackathons" },
    { icon: UsersRound, num: activeTeams.length, label: "My active teams", to: "/teams" },
    { icon: Send, num: pendingSent, label: "Requests I sent", to: "/requests" },
    { icon: Inbox, num: toReview, label: "Waiting for my reply", to: "/requests" },
  ];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{greeting()}, {user.name.split(" ")[0]}</h1>
          <p className="muted">Here is what is happening with your hackathons and teams.</p>
        </div>
      </div>

      <div className="two-col" style={{ alignItems: "stretch" }}>
        <div className="grid tight">
          {tiles.map((t) => (
            <Link key={t.label} to={t.to} className="card stat-tile">
              <div className="muted"><t.icon />{t.label}</div>
              <div className="num">{t.num}</div>
            </Link>
          ))}
        </div>

        <div className="card">
          <div className="row" style={{ flexWrap: "nowrap", gap: 16 }}>
            <ProgressRing percent={percent} size={68} />
            <div className="grow">
              <h3>Profile {percent === 100 ? "complete" : "completion"}</h3>
              <p className="muted">
                {percent === 100 ? "Your profile is ready for matching." : "Missing: " + missing.slice(0, 3).join(", ") + (missing.length > 3 ? ` +${missing.length - 3}` : "")}
              </p>
            </div>
          </div>
          {percent < 100 && <Link to="/profile" className="btn tonal small" style={{ marginTop: 14 }}>Complete profile</Link>}
        </div>
      </div>

      {pending.map((g) => (
        <div key={g.team._id} className="card rate-card" style={{ marginTop: 20 }}>
          <div className="row" style={{ gap: 8 }}>
            <Star className="star-filled" width={20} height={20} />
            <h3>Rate your teammates from {g.hackathon.name}</h3>
          </div>
          <p className="muted" style={{ marginTop: 4 }}>
            {g.team.name} is done. Your ratings help other students pick good teammates. Reviews are anonymous.
          </p>
          <div className="list" style={{ marginTop: 12 }}>
            {g.teammates.map((p) => (
              <div key={p._id} className="list-row">
                <Avatar name={p.name} size={34} />
                <div className="grow"><b>{p.name}</b><div className="muted">{p.role}</div></div>
                <button className="btn small" onClick={() => setRating({ team: g.team, person: p })}>Rate</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {rating && <RateDialog team={rating.team} person={rating.person} onClose={(saved) => { setRating(null); if (saved) loadPending(); }} />}

      <div className="section-title">
        <div>
          <h2 style={{ margin: 0 }}>Recommended for you</h2>
          <p className="muted">Open hackathons, your domains first, then the closest deadline.</p>
        </div>
        <Link to="/hackathons" className="btn text small">All hackathons <ChevronRight /></Link>
      </div>
      {data.recommended.length === 0 ? <Empty icon={CalendarClock} title="Nothing open right now">New hackathons will show up here.</Empty> : (
        <div className="list">
          {data.recommended.map((h) => {
            const c = countdown(h.deadline);
            return (
              <Link key={h._id} to={"/hackathons/" + h._id} className="list-row row-title">
                <div className="grow">
                  <div className="row" style={{ gap: 8 }}>
                    <h3>{h.name}</h3>
                    {h.matchesDomain && <span className="badge tertiary" style={{ margin: 0 }}>Matches your interests</span>}
                    {h.myTeam && <span className="badge green" style={{ margin: 0 }}>Team: {h.myTeam}</span>}
                  </div>
                  <div className="muted">{h.domain} · {h.mode} · starts {fmtShort(h.startDate)}</div>
                </div>
                <span className={"badge " + c.tone}>{c.text}</span>
              </Link>
            );
          })}
        </div>
      )}

      <div className="section-title">
        <h2>My teams</h2>
        <Link to="/teams/new" className="btn text small">Create team <ChevronRight /></Link>
      </div>
      {activeTeams.length === 0 ? (
        <Empty icon={UsersRound} title="You are not in a team yet" action={<Link to="/teams" className="btn tonal">Explore teams</Link>}>
          Join an open team or start your own.
        </Empty>
      ) : (
        <div className="grid">{activeTeams.map((t) => <TeamCard key={t._id} team={t} />)}</div>
      )}

      {pastTeams.length > 0 && (
        <>
          <h2>Past teams</h2>
          <div className="list">
            {pastTeams.map((t) => (
              <Link key={t._id} to={"/teams/" + t._id} className="list-row row-title">
                <div className="grow"><h3>{t.name}</h3><div className="muted">{t.hackathon?.name} · {t.memberCount} members</div></div>
                <span className="badge plain">Ended</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
