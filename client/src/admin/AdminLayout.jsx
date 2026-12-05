import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { Activity, Users, UsersRound, Trophy, ArrowLeft, LogOut, Sun, Moon, Menu, Star } from "lucide-react";
import api, { errMsg } from "../api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../theme/ThemeContext";
import { useToast } from "../components/Feedback";

// The admin console always uses this slate palette, whatever colour the user picked
const ADMIN_PALETTE = { seed: "#4F6377", style: "neutral" };

const TITLES = { "": "Overview", users: "Users", teams: "Teams", hackathons: "Hackathons", reviews: "Reviews" };

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const theme = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [side, setSide] = useState(false);

  useEffect(() => {
    theme.setOverride(ADMIN_PALETTE);
    return () => theme.setOverride(null);
  }, []);

  const load = useCallback(async () => {
    try {
      const [u, t, h, r] = await Promise.all([api.get("/users/admin/all"), api.get("/teams/admin/all"), api.get("/hackathons"), api.get("/reviews/admin/all")]);
      setData({ users: u.data, teams: t.data, hackathons: h.data, reviews: r.data });
    } catch (err) { toast(errMsg(err), "error"); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => setSide(false), [location.pathname]);

  const section = location.pathname.replace(/^\/admin\/?/, "").split("/")[0];
  const links = [
    { to: "/admin", end: true, icon: Activity, label: "Overview" },
    { to: "/admin/users", icon: Users, label: "Users", count: data?.users.length },
    { to: "/admin/teams", icon: UsersRound, label: "Teams", count: data?.teams.length },
    { to: "/admin/hackathons", icon: Trophy, label: "Hackathons", count: data?.hackathons.length },
    { to: "/admin/reviews", icon: Star, label: "Reviews", count: data?.reviews.length },
  ];

  return (
    <div className="admin">
      <aside className={"admin-side" + (side ? " open" : "")}>
        <div className="admin-brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" width="18" height="18">
              <circle cx="7" cy="12" r="3.2" /><circle cx="17" cy="12" r="3.2" /><path d="M10.2 12h3.6" />
            </svg>
          </span>
          <div><b>Assemble</b><span>admin console</span></div>
        </div>

        <nav className="admin-nav">
          <div className="label">Manage</div>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => "admin-link" + (isActive ? " active" : "")}>
              <l.icon />{l.label}
              {l.count !== undefined && <span className="count">{l.count}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="foot">
          <button className="admin-link" onClick={() => theme.setMode(theme.dark ? "light" : "dark")}>
            {theme.dark ? <Sun /> : <Moon />}{theme.dark ? "Light mode" : "Dark mode"}
          </button>
          <Link to="/dashboard" className="admin-link"><ArrowLeft />Back to student app</Link>
          <button className="admin-link" onClick={() => { logout(); navigate("/"); }}><LogOut />Sign out</button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <button className="icon-btn admin-burger" onClick={() => setSide(!side)} aria-label="Menu"><Menu /></button>
          <span className="crumb">admin / <b>{TITLES[section] ?? section}</b></span>
          <span className="env"><span className="dot" />Signed in as {user.name}</span>
        </header>
        <div className="admin-content">
          {data ? <Outlet context={{ ...data, reload: load }} /> : <div className="skeleton" />}
        </div>
      </div>
    </div>
  );
}
