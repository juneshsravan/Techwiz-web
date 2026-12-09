
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  Users,
  CalendarDays,
  Megaphone,
  ClipboardList,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Home,
  AlertCircle,
} from "lucide-react";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminName, setAdminName] = useState("Administrator");
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    members: 0,
    events: 0,
    announcements: 0,
    registrations: 0,
  });

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        navigate("/login", { replace: true });
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (profileError || !profile || profile.role !== "admin") {
        setAuthorized(false);
        setError("You are not authorized to access the Admin Portal.");
        return;
      }

      setAuthorized(true);
      setAdminName(profile.full_name || "Administrator");

      const [
        membersResult,
        eventsResult,
        announcementsResult,
        registrationsResult,
      ] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("events").select("*", { count: "exact", head: true }),
        supabase.from("announcements").select("*", { count: "exact", head: true }),
        supabase.from("event_registrations").select("*", { count: "exact", head: true }),
      ]);

      const errors = [
        membersResult.error,
        eventsResult.error,
        announcementsResult.error,
        registrationsResult.error,
      ].filter(Boolean);

      if (errors.length) {
        console.error("Dashboard count errors:", errors);
        setError("Some statistics could not be loaded. Check your Supabase RLS policies.");
      }

      setStats({
        members: membersResult.count ?? 0,
        events: eventsResult.count ?? 0,
        announcements: announcementsResult.count ?? 0,
        registrations: registrationsResult.count ?? 0,
      });
    } catch (err) {
      console.error(err);
      setError("Something went wrong while loading the dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Unable to sign out. Please try again.");
      return;
    }

    navigate("/login", { replace: true });
  }

  const cards = [
    { title: "Total Members", value: stats.members, icon: Users, color: "text-cyan-400" },
    { title: "Total Events", value: stats.events, icon: CalendarDays, color: "text-purple-400" },
    { title: "Announcements", value: stats.announcements, icon: Megaphone, color: "text-pink-400" },
    { title: "Registrations", value: stats.registrations, icon: ClipboardList, color: "text-emerald-400" },
  ];

  const managementItems = [
    {
      title: "Manage Events",
      description: "Create and maintain club events.",
      icon: CalendarDays,
      route: "/manage-events",
    },
    {
      title: "Manage Announcements",
      description: "Publish important club updates.",
      icon: Megaphone,
      route: "/manage-announcements",
    },
    {
      title: "Manage Registrations",
      description: "Review event registrations.",
      icon: ClipboardList,
      route: "/manage-registrations",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] text-cyan-300">
        <RefreshCw className="mr-3 animate-spin" />
        Checking administrator access...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] px-6 text-white">
        <div className="max-w-md rounded-2xl border border-red-400/20 bg-[#0D1323] p-8 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={45} />
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="mt-4 text-gray-400">
            {error || "You do not have administrator permission."}
          </p>
          <button onClick={() => navigate("/")} className="mt-6 rounded-lg bg-cyan-400 px-6 py-3 font-bold text-black">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050711] text-white md:flex">
      <aside className="border-b border-white/10 bg-[#080D1B] p-6 md:min-h-screen md:w-72 md:border-b-0 md:border-r">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-400">
            <ShieldCheck size={27} />
          </div>
          <div>
            <h1 className="text-xl font-black">TECH<span className="text-cyan-400">WIZ</span></h1>
            <p className="text-xs tracking-widest text-gray-500">ADMIN PORTAL</p>
          </div>
        </div>

        <nav className="mt-10 space-y-3">
          <button className="flex w-full items-center gap-3 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-left text-cyan-300">
            <Home size={19} /> Dashboard
          </button>

          <button onClick={() => navigate("/admin/members")} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-gray-400 transition hover:bg-white/5 hover:text-white">
            <Users size={19} /> Manage Members
          </button>

          {managementItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.route} onClick={() => navigate(item.route)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-gray-400 transition hover:bg-white/5 hover:text-white">
                <Icon size={19} /> {item.title}
              </button>
            );
          })}
        </nav>

        <button onClick={() => navigate("/")} className="mt-10 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-gray-400 hover:bg-white/5 hover:text-white">
          <Home size={19} /> Back to Website
        </button>

        <button onClick={handleLogout} className="mt-3 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-300 hover:bg-red-400/10">
          <LogOut size={19} /> Sign Out
        </button>
      </aside>

      <main className="flex-1 p-6 md:p-10">
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm tracking-widest text-cyan-400">ADMINISTRATION</p>
            <h2 className="mt-2 text-3xl font-black md:text-4xl">Dashboard Overview</h2>
            <p className="mt-3 text-gray-400">Welcome back, {adminName}.</p>
          </div>

          <button onClick={loadDashboard} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-gray-300 hover:border-cyan-400/40">
            <RefreshCw size={17} /> Refresh
          </button>
        </header>

        {error && (
          <div className="mt-6 rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-4 text-sm text-yellow-200">
            {error}
          </div>
        )}

        <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-2xl border border-white/10 bg-[#0D1323] p-6 transition hover:border-cyan-400/30">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">{card.title}</p>
                  <Icon className={card.color} size={24} />
                </div>
                <h3 className="mt-6 text-4xl font-black">{card.value}</h3>
                <p className="mt-2 text-xs text-gray-500">Current database count</p>
              </div>
            );
          })}
        </section>

        <section className="mt-12">
          <h3 className="text-2xl font-bold">Club Management</h3>
          <p className="mt-2 text-gray-400">Manage TechWiz activities from one place.</p>

          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {managementItems.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.route} onClick={() => navigate(item.route)} className="rounded-2xl border border-white/10 bg-[#0D1323] p-6 text-left transition hover:-translate-y-1 hover:border-cyan-400/40">
                  <div className="inline-flex rounded-xl bg-cyan-400/10 p-4 text-cyan-300"><Icon size={26} /></div>
                  <h4 className="mt-5 text-lg font-bold">{item.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-gray-400">{item.description}</p>
                  <p className="mt-5 text-sm font-semibold text-cyan-300">Open management →</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-12">
          <h3 className="text-2xl font-bold">Member & Lead Management</h3>
          <p className="mt-2 text-gray-400">
            Approve memberships, assign domain leads and manage member roles.
          </p>

          <button onClick={() => navigate("/admin/members")} className="mt-6 w-full rounded-2xl border border-purple-400/20 bg-purple-400/5 p-6 text-left transition hover:border-purple-400/50">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-purple-400/10 p-4 text-purple-300">
                <Users size={28} />
              </div>
              <div>
                <h4 className="text-lg font-bold text-purple-300">Open Member Management →</h4>
                <p className="mt-2 text-gray-400">
                  Review pending members and promote approved members to leads.
                </p>
              </div>
            </div>
          </button>
        </section>
      </main>
    </div>
  );
}
