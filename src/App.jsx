
import React from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

// Main pages
import HomePage from "./pages/HomePage";
import SkillsDiscovery from "./pages/SkillsDiscovery";
import TeamFinder from "./pages/TeamFinder";
import Projects from "./pages/Projects";

// Authentication
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Member dashboard
import Dashboard from "./pages/Dashboard";
import EditProfile from "./pages/EditProfile";
import Members from "./pages/Members";

// Lead dashboard
import LeadDashboard from "./pages/LeadDashboard";

// Admin dashboard
import AdminDashboard from "./pages/AdminDashboard";
import AdminProjects from "./pages/AdminProjects";
import AdminResources from "./pages/AdminResources";
import AdminMembers from "./pages/Members";
import AdminDomains from "./pages/AdminDomains";
import AdminCertificates from "./pages/AdminCertificates";
import AdminActivityLogs from "./pages/AdminActivityLogs";

// Events
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import ManageEvents from "./pages/ManageEvents";
import ManageRegistrations from "./pages/ManageRegistrations";

// Announcements
import Announcements from "./pages/Announcements";
import ManageAnnouncements from "./pages/ManageAnnouncements";

// Reusable back-to-admin navigation
function AdminSection({ children }) {
  const navigate = useNavigate();

  return (
    <>
      {children}

      <button
        type="button"
        onClick={() => navigate("/admin")}
        aria-label="Back to Admin Dashboard"
        className="fixed bottom-5 left-5 z-[100] flex items-center gap-2 rounded-xl border border-purple-400/30 bg-[#17112b] px-5 py-3 text-sm font-bold text-white shadow-[0_0_25px_rgba(168,85,247,0.25)] transition hover:-translate-y-1 hover:border-purple-300 hover:bg-purple-600"
      >
        <span aria-hidden="true">←</span>
        Back to Admin Dashboard
      </button>
    </>
  );
}

function App() {
  return (
    <Routes>
      {/* ================= HOME ================= */}

      <Route path="/" element={<HomePage />} />

      {/* ================= AUTHENTICATION ================= */}

      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* ================= DISCOVERY ================= */}

      <Route path="/skills" element={<SkillsDiscovery />} />
      <Route path="/team-finder" element={<TeamFinder />} />
      <Route path="/projects" element={<Projects />} />

      {/* ================= MEMBER ================= */}

      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/edit-profile" element={<EditProfile />} />
      <Route path="/members" element={<Members />} />

      {/* ================= LEAD ================= */}

      <Route path="/lead" element={<LeadDashboard />} />
      <Route path="/lead-dashboard" element={<LeadDashboard />} />

      {/* ================= ADMIN DASHBOARD ================= */}

      <Route path="/admin" element={<AdminDashboard />} />

      {/* Members */}
      <Route
  path="/admin/members"
  element={
    <AdminSection>
      <AdminMembers />
    </AdminSection>
  }
/>

      {/* Domains */}
      <Route
        path="/manage-domains"
        element={
          <AdminSection>
            <AdminDomains />
          </AdminSection>
        }
      />

      {/* Events */}
      <Route
        path="/manage-events"
        element={
          <AdminSection>
            <ManageEvents />
          </AdminSection>
        }
      />

      {/* Announcements */}
      <Route
        path="/manage-announcements"
        element={
          <AdminSection>
            <ManageAnnouncements />
          </AdminSection>
        }
      />

      {/* Projects */}
      <Route
        path="/manage-projects"
        element={
          <AdminSection>
            <AdminProjects />
          </AdminSection>
        }
      />

      {/* Certificates */}
      <Route
        path="/admin-certificates"
        element={
          <AdminSection>
            <AdminCertificates />
          </AdminSection>
        }
      />

      {/* Registrations */}
      <Route
        path="/manage-registrations"
        element={
          <AdminSection>
            <ManageRegistrations />
          </AdminSection>
        }
      />

      {/* Club Resources */}
      <Route
        path="/admin/resources"
        element={
          <AdminSection>
            <AdminResources />
          </AdminSection>
        }
      />

      {/* Activity Logs */}
      <Route
        path="/admin/activity-logs"
        element={
          <AdminSection>
            <AdminActivityLogs />
          </AdminSection>
        }
      />

      {/* ================= PUBLIC EVENTS ================= */}

      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<EventDetails />} />

      {/* ================= PUBLIC ANNOUNCEMENTS ================= */}

      <Route
        path="/announcements"
        element={<Announcements />}
      />

      {/* ================= UNKNOWN ROUTES ================= */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

export default App;
