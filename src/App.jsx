
import { useState } from "react";
import { Routes, Route } from "react-router-dom";

import SkillsDiscovery from "./pages/SkillsDiscovery";
import TeamFinder from "./pages/TeamFinder";
import Projects from "./pages/Projects";

import EditProfile from "./pages/EditProfile";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import Announcements from "./pages/Announcements";
import ManageEvents from "./pages/ManageEvents";
import ManageAnnouncements from "./pages/ManageAnnouncements";
import ManageRegistrations from "./pages/ManageRegistrations";

import AdminDashboard from "./pages/AdminDashboard";
import AdminMembers from "./pages/AdminMembers";
import AdminDomains from "./pages/AdminDomains";
import AdminProjects from "./pages/AdminProjects";
import AdminCertificates from "./pages/AdminCertificates";
import AdminResources from "./pages/AdminResources";
import AdminActivityLogs from "./pages/AdminActivityLogs";

import LeadDashboard from "./pages/LeadDashboard";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";

import {
  ArrowUpRight,
  Menu,
  X,
  Zap,
  Code2,
  BrainCircuit,
  Shield,
  Palette,
  Database,
  Trophy,
  Users,
  CalendarDays,
  Sparkles,
  Terminal,
} from "lucide-react";

// Technical domains
const domains = [
  {
    name: "Artificial Intelligence",
    description:
      "Explore machine learning, AI tools and intelligent systems.",
    icon: BrainCircuit,
  },
  {
    name: "Web Development",
    description:
      "Build modern websites, applications and digital products.",
    icon: Code2,
  },
  {
    name: "Cybersecurity",
    description:
      "Learn ethical hacking, security and digital protection.",
    icon: Shield,
  },
  {
    name: "UI / UX Design",
    description:
      "Transform creative ideas into beautiful user experiences.",
    icon: Palette,
  },
  {
    name: "Data Science",
    description:
      "Discover insights through data and analytics.",
    icon: Database,
  },
  {
    name: "Competitive Programming",
    description:
      "Strengthen problem-solving and coding skills.",
    icon: Terminal,
  },
];

// Homepage event previews
const events = [
  {
    type: "WORKSHOP",
    title: "AI & Machine Learning",
    date: "Coming Soon",
    description:
      "Explore the possibilities of artificial intelligence.",
  },
  {
    type: "HACKATHON",
    title: "TechWiz Innovation Challenge",
    date: "Coming Soon",
    description:
      "Turn your ideas into innovative solutions.",
  },
  {
    type: "CODING",
    title: "Code Clash",
    date: "Coming Soon",
    description:
      "Challenge yourself and compete with fellow coders.",
  },
];

// Homepage
function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    ["Home", "#home"],
    ["About", "#about"],
    ["Domains", "#domains"],
    ["Events", "/events"],
    ["Announcements", "/announcements"],
    ["Team", "#team"],
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Navigation */}
      <header className="fixed top-0 z-50 w-full border-b border-white/10 bg-[#050711]/85 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#home" className="flex items-center gap-2">
            <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-400">
              <Zap size={25} />
            </div>

            <span className="text-2xl font-black tracking-wider">
              TECH<span className="text-cyan-400">WIZ</span>
              <span className="text-purple-400">.</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map(([name, link]) => (
              <a
                key={name}
                href={link}
                className="text-sm text-gray-300 transition hover:text-cyan-400"
              >
                {name}
              </a>
            ))}

            <a
              href="/members"
              className="text-sm text-gray-300 transition hover:text-cyan-400"
            >
              Members
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="/login"
              className="rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400 hover:text-cyan-300"
            >
              Sign In
            </a>

            <a
              href="/signup"
              className="rounded-lg bg-cyan-400 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-300"
            >
              Join TechWiz
              <ArrowUpRight className="ml-1 inline" size={16} />
            </a>
          </div>

          <button
            className="text-white md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {/* Mobile navigation */}
        {menuOpen && (
          <div className="border-t border-white/10 bg-[#080D1B] p-6 md:hidden">
            {navLinks.map(([name, link]) => (
              <a
                key={name}
                href={link}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-white/10 py-4 text-gray-300"
              >
                {name}
              </a>
            ))}

            <a
              href="/members"
              onClick={() => setMenuOpen(false)}
              className="block border-b border-white/10 py-4 text-gray-300"
            >
              Members
            </a>

            <a
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="mt-5 block rounded-lg border border-cyan-400 p-3 text-center font-bold text-cyan-300"
            >
              Sign In
            </a>

            <a
              href="/signup"
              onClick={() => setMenuOpen(false)}
              className="mt-3 block rounded-lg bg-cyan-400 p-3 text-center font-bold text-black"
            >
              Join TechWiz
              <ArrowUpRight className="ml-1 inline" size={16} />
            </a>
          </div>
        )}
      </header>

      {/* Hero section */}
      <section
        id="home"
        className="neon-grid relative flex min-h-screen items-center px-6 pb-20 pt-32"
      >
        <div className="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="pointer-events-none absolute -right-40 top-60 h-96 w-96 rounded-full bg-purple-600/15 blur-[120px]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-16 lg:grid-cols-2">
          <div>
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/5 px-4 py-2 text-xs font-semibold tracking-widest text-cyan-300">
              <Sparkles size={15} />
              STUDENT TECHNOLOGY COMMUNITY
            </div>

            <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl lg:text-8xl">
              Innovate.
              <br />
              Create.
              <br />
              <span className="neon-text">Inspire.</span>
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-gray-400">
              Welcome to TechWiz — a community of curious minds,
              creative thinkers and future innovators. Learn new
              technologies, build amazing projects and grow together.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href="/signup"
                className="rounded-lg bg-cyan-400 px-7 py-4 font-bold text-black shadow-[0_0_30px_rgba(0,229,255,0.25)] transition hover:-translate-y-1 hover:bg-cyan-300"
              >
                Join Our Community
                <ArrowUpRight className="ml-2 inline" size={18} />
              </a>

              <a
                href="#domains"
                className="rounded-lg border border-white/20 px-7 py-4 font-semibold text-white transition hover:border-cyan-400 hover:text-cyan-300"
              >
                Explore Domains
              </a>
            </div>

            <div className="mt-12 flex items-center gap-4 text-sm text-gray-500">
              <span className="h-px w-12 bg-cyan-400" />
              BUILD • LEARN • CONNECT
            </div>
          </div>

          {/* Hero illustration */}
          <div className="relative mx-auto flex aspect-square w-full max-w-lg items-center justify-center">
            <div className="absolute inset-8 rounded-full border border-cyan-400/20" />
            <div className="absolute inset-16 rounded-full border border-purple-400/20" />
            <div className="absolute inset-24 rounded-full border border-cyan-400/20" />
            <div className="absolute h-64 w-64 rounded-full bg-cyan-400/10 blur-[90px]" />

            <div className="relative flex h-56 w-56 items-center justify-center rounded-[40px] border border-cyan-300/40 bg-[#0D1930]/90 shadow-[0_0_70px_rgba(0,229,255,0.18)] sm:h-72 sm:w-72">
              <div className="text-center">
                <Zap
                  size={90}
                  className="mx-auto text-cyan-300 drop-shadow-[0_0_25px_rgba(0,229,255,0.8)]"
                />

                <p className="mt-5 text-3xl font-black tracking-widest">
                  TECHWIZ
                </p>

                <p className="mt-2 text-xs tracking-[0.4em] text-purple-300">
                  BE INNOVATIVE
                </p>
              </div>
            </div>

            <div className="absolute right-0 top-16 rounded-xl border border-purple-400/30 bg-[#10172A] p-4 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <BrainCircuit className="text-purple-400" size={30} />
              <p className="mt-2 text-xs text-gray-300">AI / ML</p>
            </div>

            <div className="absolute bottom-16 left-0 rounded-xl border border-cyan-400/30 bg-[#10172A] p-4 shadow-[0_0_30px_rgba(0,229,255,0.15)]">
              <Code2 className="text-cyan-400" size={30} />
              <p className="mt-2 text-xs text-gray-300">DEVELOP</p>
            </div>
          </div>
        </div>
      </section>

      {/* About section */}
      <section
        id="about"
        className="border-y border-white/5 bg-[#090D1A] px-6 py-24"
      >
        <div className="mx-auto max-w-5xl text-center">
          <p className="text-sm font-bold tracking-[0.3em] text-cyan-400">
            WHO WE ARE
          </p>

          <h2 className="mt-5 text-4xl font-black sm:text-5xl">
            More Than Just A <span className="neon-text">Tech Club.</span>
          </h2>

          <p className="mx-auto mt-7 max-w-3xl text-lg leading-8 text-gray-400">
            TechWiz brings students together to explore technology,
            exchange ideas, develop practical skills and create
            solutions that make a difference.
          </p>
        </div>
      </section>

      {/* Domains section */}
      <section id="domains" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm font-bold tracking-[0.3em] text-cyan-400">
                EXPLORE YOUR INTERESTS
              </p>

              <h2 className="mt-4 text-4xl font-black sm:text-5xl">
                Technical <span className="neon-text">Domains</span>
              </h2>
            </div>

            <p className="max-w-sm text-gray-400">
              Discover your passion and develop skills across
              exciting areas of technology.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {domains.map((domain, index) => {
              const Icon = domain.icon;

              return (
                <div
                  key={domain.name}
                  className="group rounded-2xl border border-white/10 bg-[#0D1323] p-7 transition duration-300 hover:-translate-y-2 hover:border-cyan-400/50 hover:shadow-[0_0_35px_rgba(0,229,255,0.08)]"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-cyan-300 transition group-hover:bg-cyan-400 group-hover:text-black">
                      <Icon size={28} />
                    </div>

                    <span className="text-sm text-gray-600">
                      / {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-7 text-xl font-bold">
                    {domain.name}
                  </h3>

                  <p className="mt-3 leading-7 text-gray-400">
                    {domain.description}
                  </p>

                  <a
                    href="/signup"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-cyan-400"
                  >
                    Join this domain
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Club statistics */}
      <section className="border-y border-cyan-400/10 bg-[#090D1A] px-6 py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 text-center md:grid-cols-4">
          {[
            ["01", "Community"],
            ["06+", "Tech Domains"],
            ["∞", "Ideas"],
            ["01", "Mission"],
          ].map(([value, label]) => (
            <div key={label}>
              <h3 className="text-4xl font-black text-cyan-300">
                {value}
              </h3>

              <p className="mt-3 text-sm tracking-widest text-gray-400">
                {label}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-gray-600">
          Illustrative design values. Replace with actual club statistics.
        </p>
      </section>

      {/* Events section */}
      <section id="events" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <p className="text-sm font-bold tracking-[0.3em] text-cyan-400">
              WHAT'S HAPPENING
            </p>

            <h2 className="mt-4 text-4xl font-black sm:text-5xl">
              Events & <span className="neon-text">Workshops</span>
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {events.map((event) => (
              <div
                key={event.title}
                className="rounded-2xl border border-white/10 bg-[#0D1323] p-7 transition hover:border-purple-400/50"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-purple-400/30 bg-purple-400/10 px-3 py-2 text-xs font-bold text-purple-300">
                    {event.type}
                  </span>

                  <CalendarDays className="text-cyan-400" />
                </div>

                <h3 className="mt-8 text-2xl font-bold">
                  {event.title}
                </h3>

                <p className="mt-3 leading-7 text-gray-400">
                  {event.description}
                </p>

                <p className="mt-6 text-sm font-semibold text-cyan-300">
                  {event.date}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Community section */}
      <section id="team" className="bg-[#090D1A] px-6 py-20">
        <div className="mx-auto max-w-4xl text-center">
          <Users className="mx-auto text-purple-400" size={42} />

          <h2 className="mt-6 text-4xl font-black">
            Meet The <span className="neon-text">Community</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-8 text-gray-400">
            Meet passionate students, domain leads and innovators
            who make TechWiz a place to learn and grow together.
          </p>

          <a
            href="/members"
            className="mt-8 inline-flex items-center gap-2 font-bold text-cyan-400"
          >
            Explore our members
            <ArrowUpRight size={18} />
          </a>
        </div>
      </section>

      {/* Join section */}
      <section id="join" className="px-6 py-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-cyan-400/30 bg-[#0D1930] px-7 py-16 text-center shadow-[0_0_60px_rgba(0,229,255,0.08)] sm:px-16">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-500/20 blur-[90px]" />

          <Trophy className="relative mx-auto text-cyan-300" size={45} />

          <h2 className="relative mt-7 text-4xl font-black sm:text-6xl">
            Your Ideas. Your <span className="neon-text">Future.</span>
          </h2>

          <p className="relative mx-auto mt-6 max-w-xl leading-8 text-gray-400">
            Learn, connect, collaborate and become part of
            something innovative. Your TechWiz journey starts here.
          </p>

          <a
            href="/signup"
            className="relative mt-9 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-8 py-4 font-bold text-black transition hover:bg-cyan-300"
          >
            Join TechWiz
            <ArrowUpRight size={18} />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#03050B] px-6 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 md:flex-row">
          <div>
            <h2 className="text-2xl font-black">
              TECH<span className="text-cyan-400">WIZ</span>.
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Innovate. Create. Inspire.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-gray-400">
            <a
              href="#home"
              className="transition hover:text-cyan-400"
            >
              Home
            </a>

            <a
              href="https://github.com"
              className="transition hover:text-cyan-400"
            >
              GitHub
            </a>

            <a
              href="https://instagram.com"
              className="transition hover:text-cyan-400"
            >
              Instagram
            </a>

            <a
              href="https://linkedin.com"
              className="transition hover:text-cyan-400"
            >
              LinkedIn
            </a>
          </div>

          <p className="text-sm text-gray-500">
            © 2026 TechWiz Club. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}

// Application routes
function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<HomePage />} />
      <Route path="/skills" element={<SkillsDiscovery />} />
      <Route path="/team-finder" element={<TeamFinder />} />
      <Route path="/projects" element={<Projects />} />

      {/* Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Member dashboard */}
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/edit-profile" element={<EditProfile />} />

      {/* Lead dashboard */}
      <Route path="/lead" element={<LeadDashboard />} />
      <Route path="/lead-dashboard" element={<LeadDashboard />} />

      {/* Members */}
      <Route path="/members" element={<Members />} />

      {/* Admin dashboard */}
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/members" element={<AdminMembers />} />
      <Route path="/manage-domains" element={<AdminDomains />} />
      <Route path="/manage-projects" element={<AdminProjects />} />
      <Route path="/admin-certificates" element={<AdminCertificates />} />
      <Route path="/admin/resources" element={<AdminResources />} />
      <Route path="/admin/activity-logs" element={<AdminActivityLogs />} />

      {/* Events */}
      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<EventDetails />} />
      <Route path="/manage-events" element={<ManageEvents />} />
      <Route
        path="/manage-registrations"
        element={<ManageRegistrations />}
      />

      {/* Announcements */}
      <Route path="/announcements" element={<Announcements />} />
      <Route
        path="/manage-announcements"
        element={<ManageAnnouncements />}
      />
    </Routes>
  );
}

export default App;
