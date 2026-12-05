import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Hackathons from "./pages/Hackathons";
import Teammates from "./pages/Teammates";
import Teams from "./pages/Teams";
import TeamForm from "./pages/TeamForm";
import TeamDetail from "./pages/TeamDetail";
import Requests from "./pages/Requests";
import NotFound from "./pages/NotFound";
import HackathonDetail from "./pages/HackathonDetail";
import UserProfile from "./pages/UserProfile";
import AdminLayout from "./admin/AdminLayout";
import AdminOverview from "./admin/AdminOverview";
import AdminUsers from "./admin/AdminUsers";
import AdminTeams from "./admin/AdminTeams";
import AdminHackathons from "./admin/AdminHackathons";
import AdminReviews from "./admin/AdminReviews";

function Private({ children, admin }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" />;
  return children;
}

function MainLayout() {
  return (
    <>
      <Navbar />
      <main className="container"><Outlet /></main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<Private admin><AdminLayout /></Private>}>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="teams" element={<AdminTeams />} />
        <Route path="hackathons" element={<AdminHackathons />} />
        <Route path="reviews" element={<AdminReviews />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/hackathons" element={<Hackathons />} />
        <Route path="/hackathons/:id" element={<HackathonDetail />} />
        <Route path="/users/:id" element={<Private><UserProfile /></Private>} />
        <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
        <Route path="/profile" element={<Private><Profile /></Private>} />
        <Route path="/teammates" element={<Private><Teammates /></Private>} />
        <Route path="/teams" element={<Private><Teams /></Private>} />
        <Route path="/teams/new" element={<Private><TeamForm /></Private>} />
        <Route path="/teams/:id" element={<Private><TeamDetail /></Private>} />
        <Route path="/teams/:id/edit" element={<Private><TeamForm /></Private>} />
        <Route path="/requests" element={<Private><Requests /></Private>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
