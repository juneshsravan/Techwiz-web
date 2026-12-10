import { History as HistoryIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import ClubAnalytics from "../components/ClubAnalytics";
import {
  Users,
  CalendarDays,
  CalendarPlus,
  Megaphone,
  ClipboardList,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Home,
  AlertCircle,
  Code2,
  Search,
  ArrowUpRight,
  UserCheck,
  UserPlus,
  Zap,
  BarChart3,
  Globe,
  Trophy,
  FolderKanban,
  BookOpen,
  MapPin,
  Clock,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  { title: "Dashboard", icon: Home, route: "/admin" },
  { title: "Members", icon: Users, route: "/admin/members" },
  { title: "Domains", icon: Globe, route: "/manage-domains" },
  { title: "Events", icon: CalendarDays, route: "/manage-events" },
  { title: "Announcements", icon: Megaphone, route: "/manage-announcements" },
  { title: "Projects", icon: FolderKanban, route: "/manage-projects" },
  { title: "Certificates", icon: Trophy, route: "/admin-certificates" },
  { title: "Registrations", icon: ClipboardList, route: "/manage-registrations" },
  { title: "Club Resources", icon: BookOpen, route: "/admin/resources" },
  { title: "Activity Logs", icon: HistoryIcon, route: "/admin/activity-logs" },
];

const panel =
  "rounded-2xl border border-purple-500/20 bg-gradient-to-br from-[#11132b] via-[#0c1021] to-[#090b18] shadow-[0_0_25px_rgba(139,92,246,0.08)]";

function displayName(member) {
  return member.full_name || member.email || "Unnamed Member";
}

function formatDate(value) {
  if (!value) return "Not specified";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not specified"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminName, setAdminName] = useState("Administrator");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [upcomingEvent, setUpcomingEvent] = useState(null);
  const [activity, setActivity] = useState(null);

  const [stats, setStats] = useState({
    members: null,
    events: null,
    announcements: null,
    leads: null,
    registrations: null,
    projects: null,
    pendingProjects: null,
    approvedProjects: null,
    rejectedProjects: null,
  });

  async function loadDashboard() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setAuthorized(false);
        navigate("/login", { replace: true });
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .single();

      if (profileError || profile?.role !== "admin") {
        setAuthorized(false);
        setError("You are not authorized to access the Admin Portal.");
        return;
      }

      setAuthorized(true);
      setAdminName(profile.full_name || user.email || "Administrator");

      const [
        memberCount,
        eventCount,
        announcementCount,
        leadCount,
        registrationCount,
        recentMembers,
        recentEvents,
        recentAnnouncements,
        nextEvent,
        membershipActivity,
        projectCount,
        pendingCount,
        approvedCount,
        rejectedCount,
        recentProjects,
      ] = await Promise.all([
        supabase.from("profiles").select("*", {
          count: "exact",
          head: true,
        }),

        supabase.from("events").select("*", {
          count: "exact",
          head: true,
        }),

        supabase.from("announcements").select("*", {
          count: "exact",
          head: true,
        }),

        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "lead")
          .eq("membership_status", "approved"),

        supabase.from("event_registrations").select("*", {
          count: "exact",
          head: true,
        }),

        supabase
          .from("profiles")
          .select("id, full_name, email, role, membership_status, created_at")
          .order("created_at", { ascending: false })
          .limit(5),

        supabase
          .from("events")
          .select("*")
          .order("event_date", { ascending: false })
          .limit(10),

        supabase
          .from("announcements")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(3),

        supabase
          .from("events")
          .select("*")
          .eq("status", "upcoming")
          .gte("event_date", new Date().toISOString())
          .order("event_date", { ascending: true })
          .limit(1)
          .maybeSingle(),

        loadMembershipActivity(),
        supabase.from("projects").select("id", { count: "exact", head: true }),
        supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "approved"),
        supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "rejected"),
        supabase.from("projects").select("id, title, domain, status, created_at").order("created_at", { ascending: false }).limit(5),
      ]);

      setStats({
        members: memberCount.count ?? null,
        events: eventCount.count ?? null,
        announcements: announcementCount.count ?? null,
        leads: leadCount.count ?? null,
        registrations: registrationCount.count ?? null,
        projects: projectCount.count ?? null,
        pendingProjects: pendingCount.count ?? null,
        approvedProjects: approvedCount.count ?? null,
        rejectedProjects: rejectedCount.count ?? null,
      });

      setProjects(recentProjects.data || []);
      setMembers(recentMembers.data || []);
      setEvents(recentEvents.data || []);
      setAnnouncements(recentAnnouncements.data || []);
      setUpcomingEvent(nextEvent.data || null);
      setActivity(membershipActivity.data || null);

      const results = [
        memberCount,
        eventCount,
        announcementCount,
        leadCount,
        registrationCount,
        recentMembers,
        recentEvents,
        recentAnnouncements,
        nextEvent,
        membershipActivity,
        projectCount,
        pendingCount,
        approvedCount,
        rejectedCount,
        recentProjects,
      ];

      const errors = results
        .filter((result) => result.error)
        .map((result) => result.error.message);

      if (errors.length) {
        console.error("Dashboard errors:", errors);
        setError(
          "Some dashboard data could not be loaded: " +
          [...new Set(errors)].join(" | ")
        );
      }
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMembershipActivity() {
    const today = new Date();

    const days = Array.from({ length: 7 }, (_, index) => {
      const start = new Date(today);
      start.setDate(today.getDate() - 6 + index);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(start.getDate() + 1);

      return { start, end };
    });

    const results = await Promise.all(
      days.map(({ start, end }) =>
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .gte("created_at", start.toISOString())
          .lt("created_at", end.toISOString())
      )
    );

    const failed = results.find((result) => result.error);

    if (failed) {
      return { data: null, error: failed.error };
    }

    return {
      data: days.map(({ start }, index) => ({
        label: start.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        count: results[index].count ?? 0,
      })),
      error: null,
    };
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate("/login", { replace: true });
  }

  function openPage(route) {
    setMobileMenu(false);
    navigate(route);
  }

  async function assignLead(member) {
    if (processingId !== null) return;

    if (
      member.role !== "member" ||
      member.membership_status !== "approved"
    ) return;

    if (!window.confirm(
      `Assign ${displayName(member)} the Lead role?`
    )) return;

    setProcessingId(member.id);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        navigate("/login", { replace: true });
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error("Administrator permission required.");
      }

      const { data, error } = await supabase
        .from("profiles")
        .update({ role: "lead" })
        .eq("id", member.id)
        .eq("role", "member")
        .eq("membership_status", "approved")
        .select("id, role")
        .single();

      if (error) throw error;

      if (data?.role !== "lead") {
        throw new Error("Lead role was not saved.");
      }

      await loadDashboard();

      setMessage(`${displayName(member)} is now a Lead.`);
    } catch (err) {
      setError(err.message || "Unable to assign Lead role.");
    } finally {
      setProcessingId(null);
    }
  }

  const cards = [
    {
      title: "Total Projects",
      value: stats.projects,
      icon: FolderKanban,
      color: "text-fuchsia-300",
      style: "border-fuchsia-500/40 from-fuchsia-900/40",
      iconStyle: "bg-fuchsia-500/20",
      subtitle: "Submitted projects",
    },
    {
      title: "Total Members",
      value: stats.members,
      icon: Users,
      color: "text-purple-300",
      style: "border-purple-500/40 from-purple-900/40",
      iconStyle: "bg-purple-500/20",
      subtitle: "Registered profiles",
    },
    {
      title: "Total Events",
      value: stats.events,
      icon: CalendarDays,
      color: "text-blue-300",
      style: "border-blue-500/40 from-blue-900/40",
      iconStyle: "bg-blue-500/20",
      subtitle: "Club activities",
    },
    {
      title: "Announcements",
      value: stats.announcements,
      icon: Megaphone,
      color: "text-amber-300",
      style: "border-amber-500/40 from-amber-900/30",
      iconStyle: "bg-amber-500/20",
      subtitle: "Published records",
    },
    {
      title: "Club Leads",
      value: stats.leads,
      icon: UserCheck,
      color: "text-cyan-300",
      style: "border-cyan-500/40 from-cyan-900/40",
      iconStyle: "bg-cyan-500/20",
      subtitle: "Approved leads",
    },
    {
      title: "Registrations",
      value: stats.registrations,
      icon: ClipboardList,
      color: "text-pink-300",
      style: "border-pink-500/40 from-pink-900/40",
      iconStyle: "bg-pink-500/20",
      subtitle: "Event registrations",
    },
  ];

  const quickActions = [
    {
      title: "Review Projects",
      icon: FolderKanban,
      route: "/manage-projects",
      style: "border-fuchsia-500/40 from-fuchsia-900/40 text-fuchsia-300",
    },
    {
      title: "Create Event",
      icon: CalendarPlus,
      route: "/manage-events",
      style: "border-purple-500/40 from-purple-900/40 text-purple-300",
    },
    {
      title: "New Announcement",
      icon: Megaphone,
      route: "/manage-announcements",
      style: "border-cyan-500/40 from-cyan-900/40 text-cyan-300",
    },
    {
      title: "Approve Members",
      icon: UserPlus,
      route: "/admin/members",
      style: "border-blue-500/40 from-blue-900/40 text-blue-300",
    },
    {
      title: "Manage Leads",
      icon: Users,
      route: "/admin/members",
      style: "border-pink-500/40 from-pink-900/40 text-pink-300",
    },
  ];

  const query = search.trim().toLowerCase();

  const filteredMembers = members.filter((member) =>
    `${member.full_name || ""} ${member.email || ""}`
      .toLowerCase()
      .includes(query)
  );

  const searchResults = [
    ...projects.map((project) => ({
      id: `project-${project.id}`,
      title: project.title || "Untitled Project",
      type: "Project",
      route: "/manage-projects",
    })),
    ...members.map((member) => ({
      id: `member-${member.id}`,
      title: displayName(member),
      type: "Member",
      route: "/admin/members",
    })),
    ...events.map((event) => ({
      id: `event-${event.id}`,
      title: event.title || "Untitled Event",
      type: "Event",
      route: "/manage-events",
    })),
    ...announcements.map((announcement) => ({
      id: `announcement-${announcement.id}`,
      title: announcement.title || "Announcement",
      type: "Announcement",
      route: "/manage-announcements",
    })),
  ].filter((item) =>
    item.title.toLowerCase().includes(query)
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] text-purple-300">
        <RefreshCw className="mr-3 animate-spin" />
        Loading Admin Dashboard...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] px-6 text-white">
        <div className={`${panel} max-w-md p-8 text-center`}>
          <AlertCircle className="mx-auto mb-4 text-red-400" size={45} />
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="mt-4 text-gray-400">
            {error || "Administrator permission required."}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-xl bg-purple-600 px-6 py-3 font-bold"
          >
            Back to Website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050711] text-white">

      {/* MOBILE HEADER */}

      <div className="flex items-center justify-between border-b border-purple-500/20 bg-[#0b0c1c] p-4 lg:hidden">
        <div className="flex items-center gap-3">
          <Code2 className="text-purple-400" />
          <span className="text-xl font-bold">TechWiz Club</span>
        </div>

        <button
          aria-label="Toggle navigation"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>
      </div>

      {/* SIDEBAR */}

      <aside
        className={`${
          mobileMenu ? "flex" : "hidden"
        } flex-col border-r border-purple-500/20 bg-gradient-to-b from-[#15102b] via-[#090c1b] to-[#100c24] p-5 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:overflow-y-auto`}
      >
        <div className="flex items-center gap-3 py-3">
          <div className="rounded-xl bg-purple-500/15 p-3 text-purple-400 shadow-[0_0_25px_rgba(168,85,247,0.25)]">
            <Code2 size={30} />
          </div>

          <div>
            <h1 className="text-xl font-black">TechWiz Club</h1>
            <p className="text-xs text-gray-400">Admin Portal</p>
          </div>
        </div>

        <div className="my-6 h-px bg-purple-500/20" />

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.route === "/admin";

            return (
              <button
                key={item.title}
                disabled={!item.route}
                onClick={() => openPage(item.route)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  active
                    ? "border border-purple-400/60 bg-gradient-to-r from-purple-700 to-violet-500 font-bold shadow-[0_0_20px_rgba(168,85,247,0.4)]"
                    : "text-gray-300 hover:bg-purple-500/10 hover:text-purple-200"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Icon size={19} />
                <span className="flex-1">{item.title}</span>

                {!item.route && (
                  <span className="text-[9px]">SOON</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="my-6 h-px bg-purple-500/20" />

        <button
          onClick={() => openPage("/")}
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-300 hover:bg-purple-500/10"
        >
          <ArrowUpRight size={19} />
          Back to Website
        </button>

        <div className="mt-auto pt-8">
          <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-900/30 to-[#090c1b] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-purple-400 bg-purple-600/20 font-bold text-purple-200">
                {adminName.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {adminName}
                </p>
                <span className="text-xs text-purple-300">
                  Administrator
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="mt-5 flex w-full items-center gap-2 rounded-lg p-2 text-sm text-red-400 hover:bg-red-500/10"
            >
              <LogOut size={17} />
              Log Out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="relative min-h-screen overflow-hidden p-4 sm:p-6 lg:ml-64 lg:p-8">

        {/* BACKGROUND GLOW */}

        <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-purple-700/10 blur-[100px]" />
        <div className="pointer-events-none absolute right-0 top-40 h-72 w-72 rounded-full bg-blue-600/10 blur-[100px]" />

        <div className="relative z-10">

          {/* DASHBOARD HEADER */}

          <header className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                Admin{" "}
                <span className="bg-gradient-to-r from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">
                  Dashboard
                </span>
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Manage TechWiz Club members, events and announcements.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-purple-500/20 bg-[#111326] px-4 py-3 text-xs text-purple-200">
                <CalendarDays size={16} />
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </div>

              <button
                onClick={loadDashboard}
                disabled={processingId !== null}
                className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3 text-purple-300 hover:bg-purple-500/20 disabled:opacity-50"
                title="Refresh dashboard"
                aria-label="Refresh dashboard"
              >
                <RefreshCw size={18} />
              </button>
            </div>
          </header>

          {/* SEARCH */}

          <div className="relative mt-6 max-w-xl">
            <Search
              className="absolute left-4 top-3.5 text-purple-300"
              size={19}
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recent members, events, projects..."
              className="w-full rounded-xl border border-purple-500/20 bg-[#101226] py-3 pl-12 pr-4 text-sm outline-none focus:border-purple-400"
            />

            {query && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-xl border border-purple-500/30 bg-[#111326] p-3 shadow-xl">
                {searchResults.length === 0 ? (
                  <p className="p-3 text-sm text-gray-400">
                    No matching recent records.
                  </p>
                ) : (
                  searchResults.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSearch("");
                        openPage(item.route);
                      }}
                      className="flex w-full items-center justify-between rounded-lg p-3 text-left text-sm hover:bg-purple-500/10"
                    >
                      <span>{item.title}</span>
                      <span className="text-xs text-purple-300">
                        {item.type}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* MESSAGES */}

          {error && (
            <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              <AlertCircle className="shrink-0" size={20} />
              {error}
            </div>
          )}

          {message && (
            <div role="status" className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              {message}
            </div>
          )}

          {/* STATISTICS CARDS */}

          <section className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className={`rounded-2xl border bg-gradient-to-br ${card.style} to-[#0b0e20] p-4 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-purple-500/10`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-3 ${card.iconStyle} ${card.color}`}>
                      <Icon size={24} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-gray-300">
                        {card.title}
                      </p>

                      <h3 className="mt-1 text-3xl font-black">
                        {card.value ?? "—"}
                      </h3>
                    </div>
                  </div>

                  <p className={`mt-4 text-xs ${card.color}`}>
                    {card.subtitle}
                  </p>
                </div>
              );
            })}
          </section>

          {/* MEMBERS AND QUICK ACTIONS */}

          <section className="mt-6 grid items-start gap-5 xl:grid-cols-[1.45fr_1fr]">

            {/* RECENT MEMBERS */}

            <div className={`${panel} overflow-hidden p-5`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-3 text-xl font-bold">
                  <Users className="text-purple-400" />
                  Recent Members
                </h3>

                <button
                  onClick={() => openPage("/admin/members")}
                  className="flex items-center gap-1 text-xs text-purple-300 hover:text-white"
                >
                  View All <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[570px] text-left">
                  <thead>
                    <tr className="border-b border-purple-500/20 text-xs text-gray-400">
                      <th className="py-3 pr-3">Member</th>
                      <th className="py-3 pr-3">Role</th>
                      <th className="py-3 pr-3">Membership</th>
                      <th className="py-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr
                        key={member.id}
                        className="border-b border-white/5 hover:bg-purple-500/5"
                      >
                        <td className="py-4 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-purple-400/40 bg-purple-500/15 text-sm font-bold text-purple-300">
                              {displayName(member).charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <p className="text-sm font-semibold">
                                {displayName(member)}
                              </p>

                              <p className="mt-1 text-[11px] text-gray-500">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 pr-3">
                          <span className={`rounded-full px-3 py-1 text-xs ${
                            member.role === "admin"
                              ? "bg-purple-500/20 text-purple-300"
                              : member.role === "lead"
                              ? "bg-cyan-500/15 text-cyan-300"
                              : "bg-white/10 text-gray-300"
                          }`}>
                            {member.role}
                          </span>
                        </td>

                        <td className="py-4 pr-3">
                          <span className={`rounded-full px-3 py-1 text-xs ${
                            member.membership_status === "approved"
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "bg-amber-500/10 text-amber-300"
                          }`}>
                            {member.membership_status}
                          </span>
                        </td>

                        <td className="py-4">
                          {member.role === "admin" ? (
                            <span className="flex items-center gap-1 text-xs text-purple-300">
                              <ShieldCheck size={15} />
                              Admin
                            </span>
                          ) : member.role === "member" &&
                            member.membership_status === "approved" ? (
                            <button
                              disabled={processingId !== null}
                              onClick={() => assignLead(member)}
                              className="whitespace-nowrap rounded-lg border border-purple-400/50 bg-purple-500/10 px-3 py-2 text-xs text-purple-200 hover:bg-purple-500/30 disabled:opacity-50"
                            >
                              {processingId === member.id
                                ? "Processing..."
                                : "Assign Lead"}
                            </button>
                          ) : (
                            <button
                              onClick={() => openPage("/admin/members")}
                              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:border-purple-400"
                            >
                              Manage
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredMembers.length === 0 && (
                  <p className="py-10 text-center text-sm text-gray-500">
                    No matching recent members.
                  </p>
                )}
              </div>

              <p className="mt-5 text-xs text-gray-500">
                Showing {filteredMembers.length} recent profiles
                {stats.members !== null ? ` of ${stats.members}` : ""}
              </p>
            </div>

            {/* RIGHT COLUMN */}

            <div className="space-y-5">

              {/* QUICK ACTIONS */}

              <div className={`${panel} p-5`}>
                <h3 className="flex items-center gap-3 text-xl font-bold">
                  <Zap className="text-purple-400" />
                  Quick Actions
                </h3>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {quickActions.map((action) => {
                    const Icon = action.icon;

                    return (
                      <button
                        key={action.title}
                        onClick={() => openPage(action.route)}
                        className={`flex flex-col items-center justify-center gap-3 rounded-xl border bg-gradient-to-br ${action.style} to-[#101326] px-3 py-5 transition hover:-translate-y-1 hover:brightness-125`}
                      >
                        <Icon size={27} />
                        <span className="text-center text-xs font-semibold text-white sm:text-sm">
                          {action.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UPCOMING EVENT */}

              <div className={`${panel} p-5`}>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <CalendarDays className="text-purple-400" />
                    Upcoming Event
                  </h3>

                  <button
                    onClick={() => openPage("/manage-events")}
                    className="text-xs text-purple-300"
                  >
                    View All
                  </button>
                </div>

                {upcomingEvent ? (
                  <div className="mt-4 flex items-center gap-4 rounded-xl border border-purple-500/15 bg-white/[0.02] p-3">
                    <div className="min-w-14 rounded-xl border border-purple-500/30 bg-purple-600/20 p-3 text-center">
                      <p className="text-xs uppercase text-purple-300">
                        {new Date(upcomingEvent.event_date)
                          .toLocaleDateString("en-IN", { month: "short" })}
                      </p>
                      <p className="text-2xl font-black">
                        {new Date(upcomingEvent.event_date).getDate()}
                      </p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold">
                        {upcomingEvent.title}
                      </h4>

                      <p className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                        <Clock size={13} />
                        {new Date(upcomingEvent.event_date)
                          .toLocaleTimeString("en-IN", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                        <MapPin size={13} />
                        {upcomingEvent.venue || "Venue not specified"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-6 text-sm text-gray-500">
                    No upcoming events scheduled.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ANNOUNCEMENTS AND ANALYTICS */}

          <section className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_1fr]">

            {/* RECENT ANNOUNCEMENTS */}

            <div className={`${panel} p-5`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-3 text-lg font-bold">
                  <Megaphone className="text-purple-400" />
                  Recent Announcements
                </h3>

                <button
                  onClick={() => openPage("/manage-announcements")}
                  className="whitespace-nowrap text-xs text-purple-300"
                >
                  View All
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {announcements.map((announcement) => (
                  <button
                    key={announcement.id}
                    onClick={() => openPage("/manage-announcements")}
                    className="flex w-full items-start gap-3 rounded-xl border border-purple-500/15 bg-purple-500/5 p-4 text-left hover:border-purple-400/40"
                  >
                    <div className="rounded-lg bg-purple-500/15 p-3 text-purple-300">
                      <Megaphone size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold">
                        {announcement.title || "Announcement"}
                      </h4>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-400">
                        {announcement.content ||
                          announcement.description ||
                          announcement.message ||
                          "Open announcement management to view details."}
                      </p>

                      <p className="mt-2 text-[11px] text-purple-300">
                        {formatDate(announcement.created_at)}
                      </p>
                    </div>
                  </button>
                ))}

                {announcements.length === 0 && (
                  <p className="py-6 text-sm text-gray-500">
                    No announcements available.
                  </p>
                )}
              </div>
            </div>

            {/* CLUB ANALYTICS */}

            <div className={`${panel} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-3 text-xl font-bold">
                  <BarChart3 className="text-purple-400" />
                  Club Analytics
                </h3>

                <span className="rounded-lg border border-purple-500/20 px-3 py-2 text-xs text-purple-300">
                  Last 7 Days
                </span>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                New profiles created per day
              </p>

              {activity ? (
                <MembershipChart activity={activity} />
              ) : (
                <p className="py-12 text-center text-sm text-gray-500">
                  Analytics data unavailable.
                </p>
              )}

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-purple-500/15 pt-4">
                <div>
                  <p className="text-xs text-gray-500">New Profiles</p>
                  <p className="mt-2 text-xl font-bold text-purple-300">
                    {activity
                      ? activity.reduce((sum, day) => sum + day.count, 0)
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Club Leads</p>
                  <p className="mt-2 text-xl font-bold text-cyan-300">
                    {stats.leads ?? "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Registrations</p>
                  <p className="mt-2 text-xl font-bold text-pink-300">
                    {stats.registrations ?? "—"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* PROJECT MANAGEMENT OVERVIEW */}
          <section className={`${panel} mt-6 p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-3 text-xl font-bold">
                <FolderKanban className="text-purple-400" /> Recent Project Submissions
              </h3>
              <button onClick={() => openPage("/manage-projects")} className="flex items-center gap-1 text-xs text-purple-300 hover:text-white">
                View All <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total", value: stats.projects, color: "text-purple-300" },
                { label: "Pending Review", value: stats.pendingProjects, color: "text-amber-300" },
                { label: "Approved", value: stats.approvedProjects, color: "text-emerald-300" },
                { label: "Rejected", value: stats.rejectedProjects, color: "text-red-300" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-purple-500/20 bg-white/[0.02] p-4">
                  <p className="text-xs text-gray-400">{item.label}</p>
                  <p className={`mt-2 text-2xl font-bold ${item.color}`}>{item.value ?? "—"}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-3">
              {projects.map((project) => (
                <button key={project.id} onClick={() => openPage("/manage-projects")} className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-purple-500/15 bg-purple-500/5 p-4 text-left hover:border-purple-400/40">
                  <div className="rounded-lg bg-purple-500/15 p-3 text-purple-300"><Code2 size={21} /></div>
                  <div className="min-w-0 flex-1">
                    <h4 className="break-words text-sm font-bold">{project.title}</h4>
                    <p className="mt-1 text-xs text-gray-400">{project.domain || "No domain"} · {formatDate(project.created_at)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs ${project.status === "approved" ? "bg-emerald-500/10 text-emerald-300" : project.status === "rejected" ? "bg-red-500/10 text-red-300" : "bg-amber-500/10 text-amber-300"}`}>
                    {project.status || "Unknown"}
                  </span>
                </button>
              ))}
              {projects.length === 0 && <p className="py-6 text-sm text-gray-500">{stats.projects === null ? "Project data unavailable." : "No recent project submissions found."}</p>}
            </div>
          </section>

          {/* FOOTER */}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-purple-500/10 py-5 text-xs text-gray-500">
            <p>TechWiz Club · Admin Management Portal</p>

            <p className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-purple-400" />
              Administrator access
            </p>
          </footer>
        </div>
        <ClubAnalytics />

      </main>
    </div>
  );
}

function MembershipChart({ activity }) {
  const max = Math.max(
    1,
    ...activity.map((day) => day.count)
  );

  const points = activity.map((day, index) => ({
    x: 25 + index * 58,
    y: 145 - (day.count / max) * 120,
    count: day.count,
  }));

  const line = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const area = `25,145 ${line} 373,145`;

  return (
    <div className="mt-5">
      <svg
        viewBox="0 0 400 170"
        className="w-full"
        role="img"
        aria-label={activity.map((day) =>
          `${day.label}: ${day.count} new profiles`
        ).join(", ")}
      >
        <defs>
          <linearGradient
            id="membershipGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#a855f7"
              stopOpacity="0.5"
            />
            <stop
              offset="100%"
              stopColor="#a855f7"
              stopOpacity="0.02"
            />
          </linearGradient>
        </defs>

        {[25, 55, 85, 115, 145].map((y) => (
          <line
            key={y}
            x1="25"
            y1={y}
            x2="373"
            y2={y}
            stroke="#ffffff"
            strokeOpacity="0.07"
          />
        ))}

        <polygon
          points={area}
          fill="url(#membershipGradient)"
        />

        <polyline
          points={line}
          fill="none"
          stroke="#c084fc"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r="5"
              fill="#a855f7"
              opacity="0.3"
            />

            <circle
              cx={point.x}
              cy={point.y}
              r="3"
              fill="#e9d5ff"
            />

            <text
              x={point.x}
              y={point.y - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#d8b4fe"
            >
              {point.count}
            </text>

            <text
              x={point.x}
              y="165"
              textAnchor="middle"
              fontSize="10"
              fill="#9ca3af"
            >
              {activity[index].label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
