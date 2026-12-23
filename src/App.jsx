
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
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Code2,
  BrainCircuit,
  Shield,
  Palette,
  Database,
  Trophy,
  Users,
  Sparkles,
  Terminal,
  Layers3,
  Orbit,
  MoveUpRight,
} from "lucide-react";

const domains = [
  {
    number: "01",
    name: "Artificial Intelligence",
    short: "AI / ML",
    description:
      "Explore intelligent systems, machine learning and the next generation of AI-powered ideas.",
    icon: BrainCircuit,
  },
  {
    number: "02",
    name: "Web Development",
    short: "DEVELOP",
    description:
      "Design and build modern websites, applications and meaningful digital experiences.",
    icon: Code2,
  },
  {
    number: "03",
    name: "Cybersecurity",
    short: "SECURE",
    description:
      "Understand digital security, ethical hacking and how to protect the connected world.",
    icon: Shield,
  },
  {
    number: "04",
    name: "UI / UX Design",
    short: "DESIGN",
    description:
      "Turn creative thinking into intuitive interfaces and memorable user experiences.",
    icon: Palette,
  },
  {
    number: "05",
    name: "Data Science",
    short: "DISCOVER",
    description:
      "Find patterns, tell stories with data and transform information into insight.",
    icon: Database,
  },
  {
    number: "06",
    name: "Competitive Programming",
    short: "SOLVE",
    description:
      "Sharpen logic, algorithms and problem-solving through code and collaboration.",
    icon: Terminal,
  },
];

const events = [
  {
    type: "WORKSHOP",
    title: "AI & Machine Learning",
    date: "Coming Soon",
    description:
      "Explore the possibilities of artificial intelligence and build your first intelligent solution.",
    icon: BrainCircuit,
  },
  {
    type: "HACKATHON",
    title: "TechWiz Innovation Challenge",
    date: "Coming Soon",
    description:
      "Bring your team together, solve a real problem and turn an idea into a prototype.",
    icon: Trophy,
  },
  {
    type: "CODING",
    title: "Code Clash",
    date: "Coming Soon",
    description:
      "Challenge your problem-solving skills and compete with fellow developers.",
    icon: Code2,
  },
];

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
    <main className="techwiz-site min-h-screen overflow-hidden bg-[#070711] text-white">
      <style>{`
        .techwiz-site {
          --tw-purple: #b56cff;
          --tw-pink: #ec72d7;
        }

        .tw-grid {
          background-image:
            linear-gradient(rgba(164,112,255,.045) 1px, transparent 1px),
            linear-gradient(90deg,rgba(164,112,255,.045) 1px, transparent 1px);
          background-size: 48px 48px;
        }

        .tw-gradient-text {
          background: linear-gradient(
            100deg,
            #b89aff 5%,
            #e47bd7 48%,
            #8d9cff 95%
          );
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .tw-glass {
          background: linear-gradient(
            145deg,
            rgba(26,20,44,.82),
            rgba(12,12,25,.88)
          );
          border: 1px solid rgba(205,160,255,.16);
          backdrop-filter: blur(18px);
        }

        .tw-orbit {
          position: absolute;
          border: 1px solid rgba(190,137,255,.25);
          border-radius: 9999px;
          pointer-events: none;
        }

        .tw-orbit-a {
          animation: tw-spin 34s linear infinite;
        }

        .tw-orbit-b {
          animation: tw-spin 48s linear infinite reverse;
        }

        .tw-orbit-c {
          animation: tw-pulse 6s ease-in-out infinite;
        }

        .tw-logo {
          filter: drop-shadow(0 0 26px rgba(190,105,255,.28));
          animation: tw-logo-float 6s ease-in-out infinite;
        }

        .tw-float {
          animation: tw-float 5s ease-in-out infinite;
        }

        .tw-float-delay {
          animation: tw-float 5.8s ease-in-out -2.2s infinite;
        }

        .tw-reveal {
          animation: tw-rise .85s both;
        }

        .tw-card {
          transition:
            transform .3s ease,
            border-color .3s ease,
            background .3s ease,
            box-shadow .3s ease;
        }

        .tw-card:hover {
          transform: translateY(-7px);
          border-color: rgba(197,139,255,.48);
          box-shadow: 0 22px 60px rgba(117,62,185,.13);
        }

        @keyframes tw-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes tw-pulse {
          0%, 100% {
            opacity: .45;
            transform: scale(.98);
          }
          50% {
            opacity: 1;
            transform: scale(1.02);
          }
        }

        @keyframes tw-logo-float {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-7px) scale(1.018);
          }
        }

        @keyframes tw-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-12px);
          }
        }

        @keyframes tw-rise {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        html {
          scroll-behavior: smooth;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      {/* Navigation */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.07] bg-[#070711]/85 backdrop-blur-2xl">
        <nav className="mx-auto flex h-[82px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <a
            href="#home"
            className="flex items-center gap-3"
            aria-label="TechWiz home"
          >
            <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-purple-300/30 bg-[#171022] shadow-[0_0_22px_rgba(168,85,247,.15)]">
              <img
                src="/techwiz-logo.png"
                alt="TechWiz emblem"
                className="h-full w-full rounded-full object-cover object-center"
              />
            </span>

            <span className="text-xl font-black tracking-[.08em] sm:text-2xl">
              TECH<span className="text-[#c18aff]">WIZ</span>
              <span className="text-[#ed82d9]">.</span>
            </span>
          </a>

          <div className="hidden items-center gap-7 lg:flex">
            {navLinks.map(([name, link]) => (
              <a
                key={name}
                href={link}
                className="text-[13px] font-medium text-slate-300 transition hover:text-[#d6a4ff]"
              >
                {name}
              </a>
            ))}

            <a
              href="/members"
              className="text-[13px] font-medium text-slate-300 transition hover:text-[#d6a4ff]"
            >
              Members
            </a>
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            <a
              href="/login"
              className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-purple-300/60 hover:bg-white/5"
            >
              Sign In
            </a>

            <a
              href="/signup"
              className="group rounded-xl bg-gradient-to-r from-[#bd83ff] to-[#d77ce5] px-5 py-3 text-sm font-bold text-[#170d25] shadow-[0_8px_28px_rgba(184,112,255,.2)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Join TechWiz
              <ArrowUpRight
                className="ml-1 inline transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                size={16}
              />
            </a>
          </div>

          <button
            className="rounded-lg border border-white/10 p-2 text-white sm:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#0b0915] px-6 pb-6 pt-2 sm:hidden">
            {navLinks.map(([name, link]) => (
              <a
                key={name}
                href={link}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-white/[0.07] py-3 text-sm text-slate-300"
              >
                {name}
              </a>
            ))}

            <a
              href="/members"
              onClick={() => setMenuOpen(false)}
              className="block border-b border-white/[0.07] py-3 text-sm text-slate-300"
            >
              Members
            </a>

            <div className="mt-5 flex gap-3">
              <a
                href="/login"
                className="flex-1 rounded-lg border border-white/20 py-3 text-center text-sm font-semibold"
              >
                Sign In
              </a>

              <a
                href="/signup"
                className="flex-1 rounded-lg bg-purple-400 py-3 text-center text-sm font-bold text-[#170d25]"
              >
                Join TechWiz
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section
        id="home"
        className="tw-grid relative flex min-h-[780px] items-center px-5 pb-20 pt-32 sm:px-8 lg:min-h-screen"
      >
        <div className="pointer-events-none absolute -left-48 top-36 h-[460px] w-[460px] rounded-full bg-purple-700/10 blur-[130px]" />

        <div className="pointer-events-none absolute right-[-150px] top-44 h-[520px] w-[520px] rounded-full bg-fuchsia-600/[0.09] blur-[150px]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[1.04fr_.96fr] lg:gap-6">
          <div className="tw-reveal relative z-10 pt-4 lg:pt-0">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-purple-300/25 bg-purple-400/[0.07] px-4 py-2.5 text-[11px] font-bold tracking-[.16em] text-[#d8b5ff] shadow-[0_0_30px_rgba(168,85,247,.07)]">
              <Sparkles size={15} />
              STUDENT TECHNOLOGY COMMUNITY
            </div>

            <h1 className="max-w-2xl text-[clamp(3.6rem,7.2vw,6.8rem)] font-black leading-[1.04] tracking-[-.055em]">
              Innovate.
              <br />
              Create.
              <br />
              <span className="tw-gradient-text">Inspire.</span>
            </h1>

            <p className="mt-8 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Welcome to TechWiz — a community of curious minds,
              creative thinkers and future innovators. Learn new
              technologies, build amazing projects and grow together.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#bb82ff] to-[#e17bd5] px-7 py-4 text-sm font-extrabold text-[#170d25] shadow-[0_12px_35px_rgba(184,112,255,.2)] transition hover:-translate-y-1 hover:shadow-[0_16px_42px_rgba(184,112,255,.3)]"
              >
                Join Our Community
                <ArrowUpRight
                  size={18}
                  className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>

              <a
                href="#domains"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.025] px-7 py-4 text-sm font-bold text-slate-200 transition hover:border-purple-300/50 hover:bg-purple-400/[0.06]"
              >
                Explore Domains
                <ArrowRight size={17} />
              </a>
            </div>

            <div className="mt-12 flex items-center gap-4 text-[11px] font-semibold tracking-[.22em] text-slate-500">
              <span className="h-px w-12 bg-gradient-to-r from-purple-400 to-fuchsia-400" />
              BUILD <span className="text-purple-400">•</span>
              LEARN <span className="text-purple-400">•</span>
              CONNECT
            </div>
          </div>

          {/* Animated circular TechWiz emblem */}
          <div className="relative mx-auto flex aspect-square w-full max-w-[590px] items-center justify-center lg:translate-x-3">
            <div className="absolute inset-[7%] rounded-full bg-purple-600/[0.08] blur-[85px]" />

            <div className="tw-orbit tw-orbit-a inset-[5%]" />
            <div className="tw-orbit tw-orbit-b inset-[11%] border-fuchsia-300/20" />
            <div className="tw-orbit tw-orbit-c inset-[17%] border-purple-200/25" />

            <div className="absolute inset-[23%] rounded-full border border-purple-300/20 bg-[radial-gradient(circle,rgba(101,55,145,.17),rgba(12,9,24,.5)_68%)] shadow-[0_0_100px_rgba(150,85,220,.12)]" />

            {/* The logo image is clipped into a perfect circle */}
            <div className="relative z-10 h-[54%] w-[54%] overflow-hidden rounded-full border-2 border-purple-200/40 bg-white shadow-[0_0_75px_rgba(168,85,247,.28)]">
              <img
                src="/techwiz-logo.png"
                alt="Official TechWiz wizard emblem"
                className="tw-logo h-full w-full rounded-full object-cover object-center"
              />
            </div>

            <div className="tw-float tw-glass absolute right-[1%] top-[16%] z-20 rounded-2xl px-4 py-4 shadow-xl sm:px-5">
              <BrainCircuit className="mb-2 text-[#d7a4ff]" size={27} />
              <p className="text-[11px] font-bold tracking-wide text-slate-200">
                AI / ML
              </p>
            </div>

            <div className="tw-float-delay tw-glass absolute bottom-[13%] left-[1%] z-20 rounded-2xl px-4 py-4 shadow-xl sm:px-5">
              <Code2 className="mb-2 text-[#ed9be7]" size={27} />
              <p className="text-[11px] font-bold tracking-wide text-slate-200">
                DEVELOP
              </p>
            </div>

            <div className="absolute left-[16%] top-[22%] h-2 w-2 rounded-full bg-fuchsia-300 shadow-[0_0_15px_5px_rgba(236,114,215,.45)]" />

            <div className="absolute bottom-[20%] right-[17%] h-1.5 w-1.5 rounded-full bg-purple-200 shadow-[0_0_14px_5px_rgba(190,130,255,.4)]" />
          </div>
        </div>
      </section>

      {/* About */}
      <section
        id="about"
        className="relative border-y border-white/[0.06] bg-[#0a0913] px-5 py-24 sm:px-8"
      >
        <div className="pointer-events-none absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-purple-400/40 to-transparent" />

        <div className="mx-auto max-w-5xl text-center">
          <p className="text-[11px] font-extrabold tracking-[.28em] text-[#c99aff]">
            WHO WE ARE
          </p>

          <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl">
            More Than Just A{" "}
            <span className="tw-gradient-text">Tech Club.</span>
          </h2>

          <p className="mx-auto mt-7 max-w-3xl text-base leading-8 text-slate-400 sm:text-lg">
            TechWiz brings students together to explore technology,
            exchange ideas, develop practical skills and create
            solutions that make a difference.
          </p>

          <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-3">
            {[
              {
                icon: Layers3,
                title: "Learn together",
                desc: "Grow through shared knowledge.",
              },
              {
                icon: Users,
                title: "Build community",
                desc: "Connect with curious minds.",
              },
              {
                icon: Orbit,
                title: "Create impact",
                desc: "Turn ideas into real projects.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="tw-glass rounded-2xl p-5 text-left"
                >
                  <Icon className="mb-4 text-purple-300" size={23} />
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Domains */}
      <section id="domains" className="px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-[11px] font-extrabold tracking-[.28em] text-[#c99aff]">
                EXPLORE YOUR INTERESTS
              </p>

              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Technical{" "}
                <span className="tw-gradient-text">Domains</span>
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-slate-400 sm:text-base">
              Discover your passion and develop skills across exciting
              areas of technology.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {domains.map((domain) => {
              const Icon = domain.icon;

              return (
                <article
                  key={domain.name}
                  className="tw-card rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#151123] to-[#0b0b15] p-7"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl border border-purple-300/20 bg-purple-400/[0.09] p-3.5 text-[#d4a5ff]">
                      <Icon size={25} />
                    </div>

                    <span className="text-xs font-semibold tracking-widest text-slate-600">
                      / {domain.number}
                    </span>
                  </div>

                  <h3 className="mt-7 text-xl font-bold">
                    {domain.name}
                  </h3>

                  <p className="mt-3 min-h-[76px] text-sm leading-7 text-slate-400">
                    {domain.description}
                  </p>

                  <a
                    href="/signup"
                    className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#d2a1ff]"
                  >
                    EXPLORE DOMAIN
                    <ArrowUpRight size={15} />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-purple-300/[0.09] bg-[#0b0915] px-5 py-16 sm:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 text-center md:grid-cols-4">
          {[
            ["01", "Community"],
            ["06+", "Tech Domains"],
            ["∞", "Ideas"],
            ["01", "Mission"],
          ].map(([value, label]) => (
            <div key={label}>
              <p className="tw-gradient-text text-4xl font-black sm:text-5xl">
                {value}
              </p>

              <p className="mt-3 text-[11px] font-bold tracking-[.18em] text-slate-500">
                {label.toUpperCase()}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-[11px] text-slate-600">
          Illustrative design values. Replace with actual club statistics.
        </p>
      </section>

      {/* Events */}
      <section id="events" className="px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-[11px] font-extrabold tracking-[.28em] text-[#c99aff]">
              WHAT'S HAPPENING
            </p>

            <h2 className="mt-4 text-3xl font-black sm:text-5xl">
              Events &{" "}
              <span className="tw-gradient-text">Workshops</span>
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {events.map((event) => {
              const Icon = event.icon;

              return (
                <article
                  key={event.title}
                  className="tw-card rounded-2xl border border-white/[0.08] bg-[#11101c] p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-purple-300/20 bg-purple-400/[0.08] px-3 py-1.5 text-[10px] font-extrabold tracking-[.14em] text-[#d3a4ff]">
                      {event.type}
                    </span>

                    <Icon className="text-purple-300" size={23} />
                  </div>

                  <h3 className="mt-8 text-xl font-bold">
                    {event.title}
                  </h3>

                  <p className="mt-3 min-h-[80px] text-sm leading-7 text-slate-400">
                    {event.description}
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-5">
                    <span className="text-xs font-semibold text-slate-500">
                      {event.date}
                    </span>

                    <a
                      href="/events"
                      className="text-xs font-bold text-purple-300"
                    >
                      VIEW EVENTS
                      <ArrowUpRight className="ml-1 inline" size={14} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Community */}
      <section
        id="team"
        className="relative overflow-hidden border-y border-white/[0.06] bg-[#0a0913] px-5 py-24 sm:px-8"
      >
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/[0.08] blur-[100px]" />

        <div className="relative mx-auto max-w-4xl text-center">
          <Users className="mx-auto text-purple-300" size={38} />

          <h2 className="mt-6 text-3xl font-black sm:text-5xl">
            Meet The{" "}
            <span className="tw-gradient-text">Community</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-slate-400">
            Meet passionate students, domain leads and innovators who
            make TechWiz a place to learn and grow together.
          </p>

          <a
            href="/members"
            className="mt-8 inline-flex items-center gap-2 rounded-xl border border-purple-300/30 px-6 py-3 text-sm font-bold text-purple-200 transition hover:bg-purple-400/10"
          >
            Explore our members
            <ArrowRight size={16} />
          </a>
        </div>
      </section>

      {/* Join CTA */}
      <section id="join" className="px-5 py-24 sm:px-8">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-purple-300/20 bg-gradient-to-br from-[#211333] via-[#171027] to-[#10101d] px-7 py-16 text-center shadow-[0_25px_100px_rgba(113,58,163,.12)] sm:px-16">
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-fuchsia-500/15 blur-[90px]" />

          <div className="pointer-events-none absolute -bottom-36 -left-20 h-72 w-72 rounded-full bg-purple-500/15 blur-[90px]" />

          <Trophy className="relative mx-auto text-[#d7a6ff]" size={40} />

          <h2 className="relative mt-7 text-3xl font-black sm:text-5xl">
            Your Ideas. Your{" "}
            <span className="tw-gradient-text">Future.</span>
          </h2>

          <p className="relative mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
            Learn, connect, collaborate and become part of something
            innovative. Your TechWiz journey starts here.
          </p>

          <a
            href="/signup"
            className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#bd83ff] to-[#df82d9] px-7 py-4 text-sm font-extrabold text-[#170d25] transition hover:-translate-y-1"
          >
            Join TechWiz
            <MoveUpRight size={17} />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#05050c] px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-7 md:flex-row">
          <div className="flex items-center gap-3">
            <img
              src="/techwiz-logo.png"
              alt="TechWiz logo"
              className="h-11 w-11 rounded-full object-cover"
            />

            <div>
              <h2 className="text-xl font-black tracking-wider">
                TECH<span className="text-purple-400">WIZ</span>.
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Innovate. Create. Inspire.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs font-medium text-slate-500">
            <a href="#home" className="transition hover:text-purple-300">
              Home
            </a>

            <a href="https://github.com" className="transition hover:text-purple-300">
              GitHub
            </a>

            <a href="https://instagram.com" className="transition hover:text-purple-300">
              Instagram
            </a>

            <a href="https://linkedin.com" className="transition hover:text-purple-300">
              LinkedIn
            </a>
          </div>

          <p className="text-xs text-slate-600">
            © 2026 TechWiz Club. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/skills" element={<SkillsDiscovery />} />
      <Route path="/team-finder" element={<TeamFinder />} />
      <Route path="/projects" element={<Projects />} />

      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/edit-profile" element={<EditProfile />} />

      <Route path="/lead" element={<LeadDashboard />} />
      <Route path="/lead-dashboard" element={<LeadDashboard />} />

      <Route path="/members" element={<Members />} />

      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/members" element={<AdminMembers />} />
      <Route path="/manage-domains" element={<AdminDomains />} />
      <Route path="/manage-projects" element={<AdminProjects />} />
      <Route path="/admin-certificates" element={<AdminCertificates />} />
      <Route path="/admin/resources" element={<AdminResources />} />
      <Route path="/admin/activity-logs" element={<AdminActivityLogs />} />

      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<EventDetails />} />
      <Route path="/manage-events" element={<ManageEvents />} />
      <Route path="/manage-registrations" element={<ManageRegistrations />} />

      <Route path="/announcements" element={<Announcements />} />
      <Route path="/manage-announcements" element={<ManageAnnouncements />} />
    </Routes>
  );
}

export default App;
