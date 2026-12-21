
import React, { useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Layers,
  Trophy,
  ChartNoAxesColumnIncreasing,
  CalendarDays,
  Megaphone,
  Folder,
  Settings,
  Search,
  Bell,
  CircleHelp,
  ChevronDown,
  Code2,
  BrainCircuit,
  Palette,
  Calendar,
  MonitorPlay,
  Cog,
  Plus,
  Send,
  CheckCircle2,
  Circle,
  Clock,
  TrendingUp,
  Award,
  Menu,
  X,
  ArrowUpRight,
  History,
  UserPlus,
  BarChart3,
  Zap,
} from "lucide-react";

const domains = [
  {
    name: "Development",
    lead: "Kishan K.",
    members: 22,
    projects: 2,
    color: "violet",
    icon: Code2,
    avatar: "KK",
  },
  {
    name: "AI / Data",
    lead: "Kavitha R.",
    members: 14,
    projects: 1,
    color: "emerald",
    icon: BrainCircuit,
    avatar: "KR",
  },
  {
    name: "Design & UI/UX",
    lead: "Muganth S.",
    members: 12,
    projects: 3,
    color: "pink",
    icon: Palette,
    avatar: "MS",
  },
  {
    name: "Events & Outreach",
    lead: "Divya S.",
    members: 10,
    projects: 2,
    color: "blue",
    icon: Calendar,
    avatar: "DS",
  },
  {
    name: "Content & Media",
    lead: "Arun V.",
    members: 16,
    projects: 2,
    color: "amber",
    icon: MonitorPlay,
    avatar: "AV",
  },
  {
    name: "Operations",
    lead: "Hari K.",
    members: 12,
    projects: 1,
    color: "teal",
    icon: Cog,
    avatar: "HK",
  },
];

const initialTasks = [
  {
    id: 1,
    title: "Build API Integration Module",
    members: 3,
    progress: 100,
    points: 150,
    status: "Completed",
  },
  {
    id: 2,
    title: "Fix UI Responsiveness Issues",
    members: 2,
    progress: 75,
    points: 100,
    status: "In Progress",
  },
  {
    id: 3,
    title: "Optimize Backend Performance",
    members: 4,
    progress: 40,
    points: 120,
    status: "In Progress",
  },
  {
    id: 4,
    title: "Add Test Cases & Documentation",
    members: 2,
    progress: 0,
    points: 80,
    status: "Pending",
  },
];

const leaderboard = [
  { name: "Kishan K.", domain: "Development", points: 2340, rank: 1 },
  { name: "Kavitha R.", domain: "AI / Data", points: 2180, rank: 2 },
  { name: "Muganth S.", domain: "Design", points: 1980, rank: 3 },
  { name: "Divya S.", domain: "Events", points: 1720, rank: 4 },
  { name: "Arun V.", domain: "Content", points: 1640, rank: 5 },
  { name: "Hari K.", domain: "Operations", points: 1560, rank: 6 },
  { name: "Nithish R.", domain: "Development", points: 1420, rank: 7 },
  { name: "Shruthi M.", domain: "Design", points: 1380, rank: 8 },
  { name: "Sanjay P.", domain: "AI / Data", points: 1260, rank: 9 },
  { name: "Rohith G.", domain: "Development", points: 1180, rank: 10 },
];

const history = [
  { date: "18 Dec 2026", activity: "Completed: API Integration Module", points: "+150" },
  { date: "17 Dec 2026", activity: "Reviewed PR & helped team", points: "+50" },
  { date: "16 Dec 2026", activity: "Completed: UI Fixes", points: "+100" },
  { date: "14 Dec 2026", activity: "Mentored a junior member", points: "+50" },
];

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Leads & Members", icon: Users },
  { label: "Tasks & Assignment", icon: ClipboardList },
  { label: "Points & Rewards", icon: Layers },
  { label: "Leaderboard", icon: Trophy },
  { label: "Progress & Reports", icon: ChartNoAxesColumnIncreasing },
  { label: "Events & Projects", icon: CalendarDays },
  { label: "Announcements", icon: Megaphone },
  { label: "Resources", icon: Folder },
  { label: "Settings", icon: Settings },
];

function StatCard({ title, value, icon: Icon, color, change }) {
  const colors = {
    purple: "bg-violet-100 text-violet-700",
    green: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
    orange: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className={`rounded-xl p-3 ${colors[color]}`}>
        <Icon size={27} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold text-slate-900">{value}</p>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        {change && (
          <p className="mt-1 text-xs font-bold text-emerald-600">
            ▲ {change}
          </p>
        )}
      </div>
    </div>
  );
}

function DomainCard({ domain }) {
  const Icon = domain.icon;

  const styles = {
    violet: "bg-violet-50 border-violet-100 text-violet-700",
    emerald: "bg-emerald-50 border-emerald-100 text-emerald-700",
    pink: "bg-pink-50 border-pink-100 text-pink-700",
    blue: "bg-blue-50 border-blue-100 text-blue-700",
    amber: "bg-amber-50 border-amber-100 text-amber-700",
    teal: "bg-teal-50 border-teal-100 text-teal-700",
  };

  return (
    <div className={`rounded-xl border p-3 ${styles[domain.color]}`}>
      <div className="mb-3 flex items-center gap-2">
        <Icon size={19} />
        <span className="text-xs font-bold">{domain.name}</span>
      </div>

      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-white text-sm font-extrabold shadow-sm">
        {domain.avatar}
      </div>

      <h3 className="mt-2 text-center text-sm font-extrabold text-slate-900">
        {domain.lead}
      </h3>

      <p className="mb-3 text-center text-xs text-slate-500">
        Domain Lead
      </p>

      <div className="space-y-2">
        <div className="rounded-lg bg-white/80 px-2 py-2 text-center text-xs font-semibold text-slate-700">
          <Users size={13} className="mr-1 inline" />
          {domain.members} Members
        </div>
        <div className="rounded-lg bg-white/80 px-2 py-2 text-center text-xs font-semibold text-slate-700">
          <Folder size={13} className="mr-1 inline" />
          {domain.projects} Active Projects
        </div>
      </div>
    </div>
  );
}

function LeadDashboard() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tasks, setTasks] = useState(initialTasks);
  const [taskTitle, setTaskTitle] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("Development");
  const [assignedMembers, setAssignedMembers] = useState("Select Member(s)");
  const [dueDate, setDueDate] = useState("2026-12-24");
  const [points, setPoints] = useState("100");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const completed = tasks.filter((task) => task.progress === 100).length;

  const addTask = (e) => {
    e.preventDefault();

    if (!taskTitle.trim()) {
      setMessage("Please enter a task title.");
      return;
    }

    const memberCount =
      assignedMembers === "Select Member(s)"
        ? 1
        : Number(assignedMembers);

    setTasks((previous) => [
      ...previous,
      {
        id: Date.now(),
        title: taskTitle.trim(),
        members: memberCount,
        progress: 0,
        points: Number(points) || 0,
        status: "Pending",
      },
    ]);

    setTaskTitle("");
    setAssignedMembers("Select Member(s)");
    setMessage("Task added successfully!");
  };

  const toggleTask = (id) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? {
              ...task,
              progress: task.progress === 100 ? 0 : 100,
              status: task.progress === 100 ? "Pending" : "Completed",
            }
          : task
      )
    );
  };

  const filteredLeaders = leaderboard.filter((leader) =>
    leader.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">

      {/* MOBILE SIDEBAR BACKDROP */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-white shadow-xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between bg-gradient-to-r from-violet-800 to-purple-700 px-5 text-white">
          <div>
            <h1 className="text-2xl font-black tracking-tight">
              <Zap className="mr-2 inline text-amber-300" size={24} />
              TechWiz
            </h1>
            <p className="ml-9 text-xs text-violet-200">
              SRM Tech Club
            </p>
          </div>

          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.label;

            return (
              <button
                key={item.label}
                onClick={() => {
                  setActiveNav(item.label);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  active
                    ? "bg-gradient-to-r from-violet-700 to-purple-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                }`}
              >
                <Icon size={20} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="m-3 rounded-2xl bg-gradient-to-br from-violet-800 via-purple-700 to-indigo-900 p-4 text-white">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Zap size={24} />
          </div>
          <h3 className="text-xl font-black">TechWiz</h3>
          <p className="mt-1 text-xs text-violet-200">
            Build • Collaborate • Innovate
          </p>
        </div>
      </aside>

      {/* MAIN AREA */}
      <main className="min-h-screen lg:ml-60">

        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={23} />
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {activeNav}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Lead Management & Performance Hub
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search
                className="absolute left-3 top-2.5 text-slate-400"
                size={18}
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members, tasks, domains..."
                className="w-64 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm outline-none focus:border-violet-400 lg:w-80"
              />
            </div>

            <button className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100">
              <Bell size={21} />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
            </button>

            <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100">
              <CircleHelp size={21} />
            </button>

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">
                SP
              </div>
              <div>
                <p className="text-sm font-bold">Saivarshith P.</p>
                <p className="text-xs text-slate-500">Club Lead</p>
              </div>
              <ChevronDown size={16} className="text-slate-500" />
            </div>
          </div>
        </header>

        <div className="space-y-5 p-4 sm:p-6">

          {/* STATISTICS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Members"
              value="86"
              icon={Users}
              color="purple"
              change="+12%"
            />
            <StatCard
              title="Domain Leads"
              value="6"
              icon={Layers}
              color="green"
            />
            <StatCard
              title="Active Tasks"
              value={tasks.length}
              icon={ClipboardList}
              color="blue"
              change="+24%"
            />
            <StatCard
              title="Total Points"
              value="12,460"
              icon={Trophy}
              color="orange"
              change="+18%"
            />
          </section>

          {/* DOMAIN LEADS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Users className="text-violet-700" size={22} />
                Domain Leads
                <span className="text-sm font-normal text-slate-500">
                  (Domain Heads)
                </span>
              </h2>
              <button className="text-sm font-bold text-violet-700 hover:underline">
                View All Leads <ArrowUpRight className="inline" size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {domains.map((domain) => (
                <DomainCard key={domain.name} domain={domain} />
              ))}
            </div>
          </section>

          {/* TASK ASSIGNMENT AND TASK LIST */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">

            {/* ASSIGN TASK */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-extrabold">
                <ClipboardList className="text-violet-700" size={22} />
                Assign New Task
              </h2>

              <form onSubmit={addTask} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Domain
                  </label>
                  <select
                    value={selectedDomain}
                    onChange={(e) => setSelectedDomain(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-violet-500"
                  >
                    {domains.map((domain) => (
                      <option key={domain.name}>{domain.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Assign To
                  </label>
                  <select
                    value={assignedMembers}
                    onChange={(e) => setAssignedMembers(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-violet-500"
                  >
                    <option>Select Member(s)</option>
                    <option value="1">1 Member</option>
                    <option value="2">2 Members</option>
                    <option value="3">3 Members</option>
                    <option value="4">4 Members</option>
                    <option value="5">5 Members</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Task Title
                  </label>
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Enter task title"
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Points
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                {message && (
                  <p className="text-xs font-semibold text-violet-700">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-600 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
                >
                  <Send size={17} />
                  Assign Task
                </button>
              </form>
            </div>

            {/* MY DOMAIN TASKS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <Code2 className="text-violet-700" size={22} />
                  My Domain Tasks
                  <span className="text-sm font-normal text-slate-500">
                    (Development)
                  </span>
                </h2>
                <span className="text-sm font-bold text-violet-700">
                  {completed}/{tasks.length} Completed
                </span>
              </div>

              <div className="space-y-5">
                {tasks.map((task) => (
                  <div key={task.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          onClick={() => toggleTask(task.id)}
                          title="Toggle task completion"
                        >
                          {task.progress === 100 ? (
                            <CheckCircle2
                              size={19}
                              className="text-emerald-500"
                            />
                          ) : (
                            <Circle
                              size={19}
                              className="text-violet-600"
                            />
                          )}
                        </button>
                        <span className="text-sm font-semibold text-slate-800">
                          {task.title}
                        </span>
                      </div>
                      <span className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                        +{task.points} pts
                      </span>
                    </div>

                    <div className="ml-7 mt-2 flex flex-wrap items-center gap-3">
                      <span className="text-xs text-slate-500">
                        <Users size={13} className="mr-1 inline" />
                        {task.members} Members
                      </span>
                      <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            task.progress === 100
                              ? "bg-emerald-500"
                              : "bg-violet-600"
                          }`}
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs font-bold text-slate-600">
                        {task.progress}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                Click the circle beside a task to toggle its demo completion status.
              </p>
            </div>
          </section>

          {/* ANALYTICS AND LEADERBOARD */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">

            {/* TASK COMPLETION */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
              <h2 className="mb-6 flex items-center gap-2 text-lg font-extrabold">
                <ChartNoAxesColumnIncreasing
                  className="text-violet-700"
                  size={22}
                />
                Task Completion by Domain
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-6">
                <div
                  className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background:
                      "conic-gradient(#7c3aed 0% 28%, #14b8a6 28% 53%, #ec4899 53% 68%, #3b82f6 68% 80%, #f59e0b 80% 91%, #5eead4 91% 100%)",
                  }}
                >
                  <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-2xl font-black">78%</span>
                    <span className="text-center text-[10px] text-slate-500">
                      Overall
                      <br />
                      Completion
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {[
                    ["Development", "85%", "bg-violet-600"],
                    ["AI / Data", "76%", "bg-teal-500"],
                    ["Design & UI/UX", "73%", "bg-pink-500"],
                    ["Events & Outreach", "80%", "bg-blue-500"],
                    ["Content & Media", "77%", "bg-amber-500"],
                    ["Operations", "74%", "bg-teal-300"],
                  ].map(([name, value, color]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                        {name}
                      </span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* POINTS HISTORY */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
              <div className="mb-5 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold">
                  <Layers className="text-violet-700" size={21} />
                  Points History
                </h2>
                <button className="text-xs font-bold text-violet-700">
                  View Full History →
                </button>
              </div>

              <div className="space-y-4">
                {history.map((item) => (
                  <div
                    key={item.date}
                    className="border-b border-slate-100 pb-3 last:border-0"
                  >
                    <p className="text-[11px] text-slate-400">
                      {item.date}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-700">
                        {item.activity}
                      </p>
                      <span className="shrink-0 text-xs font-extrabold text-emerald-600">
                        {item.points}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* QUICK ACTIONS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-extrabold">
                <Zap className="text-violet-700" size={22} />
                Quick Actions
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  onClick={() => {
                    setActiveNav("Tasks & Assignment");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl bg-violet-50 p-4 text-sm font-bold text-violet-800 transition hover:bg-violet-100"
                >
                  <Plus size={20} />
                  Create Task
                </button>

                <button
                  onClick={() => setActiveNav("Leads & Members")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-teal-50 p-4 text-sm font-bold text-teal-800 transition hover:bg-teal-100"
                >
                  <UserPlus size={20} />
                  Add Member
                </button>

                <button
                  onClick={() => setActiveNav("Points & Rewards")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-800 transition hover:bg-amber-100"
                >
                  <Award size={20} />
                  Give Points
                </button>

                <button
                  onClick={() => setActiveNav("Progress & Reports")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-50 p-4 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
                >
                  <BarChart3 size={20} />
                  Generate Report
                </button>
              </div>
            </div>
          </section>

          {/* LEADERBOARD */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Trophy className="text-violet-700" size={23} />
                Leaderboard
              </h2>
              <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none">
                <option>This Semester</option>
                <option>This Month</option>
                <option>All Time</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {leaderboard.slice(0, 3).map((leader) => (
                <div
                  key={leader.rank}
                  className={`rounded-2xl border p-5 text-center ${
                    leader.rank === 1
                      ? "border-amber-200 bg-amber-50"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-violet-100 text-lg font-black text-violet-800 shadow">
                    {leader.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </div>
                  <p className="mt-3 text-sm font-extrabold">
                    #{leader.rank} {leader.name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-violet-700">
                    {leader.points.toLocaleString("en-IN")} pts
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[550px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="rounded-l-lg px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Domain</th>
                    <th className="rounded-r-lg px-4 py-3 text-right">
                      Points
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLeaders.map((leader) => (
                    <tr
                      key={leader.rank}
                      className="border-b border-slate-100 hover:bg-violet-50/50"
                    >
                      <td className="px-4 py-3 font-bold">
                        {leader.rank}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {leader.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {leader.domain}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        {leader.points.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                  {filteredLeaders.length === 0 && (
                    <tr>
                      <td
                        colSpan="4"
                        className="px-4 py-6 text-center text-slate-500"
                      >
                        No matching members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="pb-5 text-center text-xs text-slate-400">
            © 2026 TechWiz Club • Lead Management & Performance Hub
          </footer>
        </div>
      </main>
    </div>
  );
}

export default LeadDashboard;
