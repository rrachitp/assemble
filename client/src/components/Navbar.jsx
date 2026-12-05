import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Palette, Menu, X, User, LayoutDashboard, ShieldCheck, LogOut } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import ThemePanel from "./ThemePanel";
import { Avatar, LogoMark } from "./ui";

function useDismiss(open, setOpen) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, setOpen]);
  return ref;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [pending, setPending] = useState(0);
  const menuRef = useDismiss(menu, setMenu);
  const themeRef = useDismiss(themeOpen, setThemeOpen);

  useEffect(() => {
    setMenu(false); setDrawer(false);
    if (!user) return setPending(0);
    Promise.all([api.get("/requests/received"), api.get("/requests/invites")])
      .then(([r, i]) => setPending([...r.data, ...i.data].filter((x) => x.status === "pending").length))
      .catch(() => {});
  }, [location.pathname, user]);

  const handleLogout = () => { logout(); navigate("/"); };

  const links = user
    ? [
        { to: "/dashboard", label: "Dashboard" },
        { to: "/hackathons", label: "Hackathons" },
        { to: "/teammates", label: "Find teammates" },
        { to: "/teams", label: "Teams" },
        { to: "/requests", label: "Requests", count: pending },
      ]
    : [{ to: "/hackathons", label: "Hackathons" }];

  const linkEls = links.map((l) => (
    <NavLink key={l.to} to={l.to} className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
      {l.label}
      {l.count > 0 && <span className="count" aria-label={l.count + " pending"}>{l.count}</span>}
    </NavLink>
  ));

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <button className="icon-btn nav-burger" onClick={() => setDrawer(!drawer)} aria-label="Menu">
            {drawer ? <X /> : <Menu />}
          </button>
          <Link to="/" className="brand"><LogoMark /> Assemble</Link>
          <div className="nav-links">{linkEls}</div>

          <div className="nav-actions">
            <div className="menu-wrap" ref={themeRef}>
              <button className="icon-btn" onClick={() => setThemeOpen(!themeOpen)} aria-label="Theme" title="Theme">
                <Palette />
              </button>
              {themeOpen && <div className="menu" style={{ padding: 0 }}><ThemePanel /></div>}
            </div>

            {user ? (
              <div className="menu-wrap" ref={menuRef}>
                <button className="avatar-btn" onClick={() => setMenu(!menu)} aria-label="Account menu">
                  <Avatar name={user.name} size={34} />
                </button>
                {menu && (
                  <div className="menu">
                    <div className="menu-head">
                      <Avatar name={user.name} size={40} />
                      <div style={{ minWidth: 0 }}>
                        <div className="truncate" style={{ fontWeight: 500 }}>{user.name}</div>
                        <div className="muted truncate">{user.email}</div>
                      </div>
                    </div>
                    <hr />
                    <Link to="/profile"><User /> Profile</Link>
                    <Link to="/dashboard"><LayoutDashboard /> Dashboard</Link>
                    {user.role === "admin" && <Link to="/admin"><ShieldCheck /> Admin console</Link>}
                    <hr />
                    <button onClick={handleLogout}><LogOut /> Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn text">Sign in</Link>
                <Link to="/register" className="btn">Create account</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <div className={"drawer" + (drawer ? " open" : "")} onClick={() => setDrawer(false)}>
        <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>{linkEls}</div>
      </div>
    </>
  );
}
