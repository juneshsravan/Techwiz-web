
import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Code2,
  Sparkles,
  Users,
  Trophy,
  Rocket,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      <style>{`
        @keyframes techwiz-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes techwiz-spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }

        @keyframes techwiz-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }

        @keyframes techwiz-pulse {
          0%, 100% { opacity: .55; transform: scale(.96); }
          50% { opacity: 1; transform: scale(1.04); }
        }

        .techwiz-orbit-one {
          animation: techwiz-spin 24s linear infinite;
        }

        .techwiz-orbit-two {
          animation: techwiz-spin-reverse 18s linear infinite;
        }

        .techwiz-orbit-three {
          animation: techwiz-spin 32s linear infinite;
        }

        .techwiz-hero-logo {
          animation: techwiz-float 5s ease-in-out infinite;
        }

        .techwiz-glow {
          animation: techwiz-pulse 4s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .techwiz-orbit-one,
          .techwiz-orbit-two,
          .techwiz-orbit-three,
          .techwiz-hero-logo,
          .techwiz-glow {
            animation: none;
          }
        }
      `}</style>

      {/* NAVBAR */}
      <nav className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link to="/" className="flex items-center gap-3">
          <div className="h-12 w-12 overflow-hidden rounded-full border border-purple-400/40 bg-[#120d24] shadow-lg shadow-purple-500/20">
            <img
              src="/techwiz-logo.png"
              alt="TechWiz logo"
              className="h-full w-full object-cover"
            />
          </div>

          <div>
            <h2 className="text-xl font-bold tracking-wide">
              TECHWIZ
            </h2>
            <p className="text-xs text-slate-400">
              Innovate. Create. Inspire.
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <a href="#about" className="transition hover:text-cyan-300">
            About
          </a>
          <a href="#domains" className="transition hover:text-cyan-300">
            Domains
          </a>
          <a href="#community" className="transition hover:text-cyan-300">
            Community
          </a>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold transition hover:border-cyan-400 hover:text-cyan-300"
          >
            Login
          </Link>

          <Link
            to="/signup"
            className="hidden rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-[#050711] transition hover:bg-cyan-300 sm:block"
          >
            Join TechWiz
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="neon-grid relative flex min-h-[680px] items-center px-6 py-20 lg:px-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/10 blur-[120px]" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-16 lg:grid-cols-2">
          {/* LEFT CONTENT */}
          <div className="fade-in text-center lg:text-left">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/5 px-4 py-2 text-sm text-cyan-300">
              <Sparkles size={16} />
              The Official TechWiz Club
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
              Innovate.
              <br />
              <span className="neon-text">Create.</span>
              <br />
              Inspire.
            </h1>

            <p className="mx-auto mt-7 max-w-xl text-base leading-8 text-slate-400 lg:mx-0 lg:text-lg">
              A community of curious minds, creative thinkers
              and future innovators. Learn together, build
              meaningful projects and turn ideas into reality.
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link
                to="/signup"
                className="group flex items-center gap-3 rounded-xl bg-cyan-400 px-7 py-4 font-bold text-[#050711] shadow-lg shadow-cyan-500/20 transition hover:-translate-y-1 hover:bg-cyan-300"
              >
                Get Started
                <ArrowRight
                  size={19}
                  className="transition group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-white/15 px-7 py-4 font-semibold text-white transition hover:border-purple-400 hover:bg-purple-500/10"
              >
                Member Login
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap justify-center gap-8 lg:justify-start">
              <div>
                <p className="text-2xl font-bold text-white">Learn</p>
                <p className="mt-1 text-xs text-slate-500">Continuously</p>
              </div>
              <div className="h-10 w-px bg-white/10" />
              <div>
                <p className="text-2xl font-bold text-white">Build</p>
                <p className="mt-1 text-xs text-slate-500">Creatively</p>
              </div>
              <div className="h-10 w-px bg-white/10" />
              <div>
                <p className="text-2xl font-bold text-white">Grow</p>
                <p className="mt-1 text-xs text-slate-500">Together</p>
              </div>
            </div>
          </div>

          {/* RIGHT: ANIMATED TECHWIZ EMBLEM */}
          <div className="relative mx-auto flex aspect-square w-full max-w-[510px] items-center justify-center">
            <div className="techwiz-glow absolute h-[85%] w-[85%] rounded-full bg-purple-600/10 blur-[70px]" />

            <div className="techwiz-orbit-three absolute h-[96%] w-[96%] rounded-full border border-dashed border-cyan-400/20">
              <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_20px_#22d3ee]" />
            </div>

            <div className="techwiz-orbit-one absolute h-[82%] w-[82%] rounded-full border border-purple-400/30">
              <span className="absolute -left-1 top-1/2 h-3 w-3 rounded-full bg-purple-400 shadow-[0_0_20px_#a855f7]" />
            </div>

            <div className="techwiz-orbit-two absolute h-[68%] w-[68%] rounded-full border border-cyan-400/25">
              <span className="absolute -right-1 top-1/2 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_18px_#22d3ee]" />
            </div>

            {/* CENTRAL EMBLEM */}
            <div className="techwiz-hero-logo relative z-10 flex h-[52%] w-[52%] items-center justify-center rounded-full border border-purple-400/50 bg-gradient-to-br from-[#20113c] via-[#100d24] to-[#071421] p-3 shadow-[0_0_70px_rgba(168,85,247,0.3)] sm:p-5">
              <div className="absolute inset-2 rounded-full border border-cyan-300/20" />

              <img
                src="/techwiz-logo.png"
                alt="Official TechWiz wizard emblem"
                className="relative z-10 h-full w-full rounded-full object-cover"
              />
            </div>

            {/* FLOATING LABELS */}
            <div className="absolute left-0 top-[18%] rounded-xl border border-cyan-400/20 bg-[#0c1425]/90 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                <Code2 size={17} />
                Innovation
              </div>
            </div>

            <div className="absolute bottom-[17%] right-0 rounded-xl border border-purple-400/20 bg-[#0c1425]/90 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-semibold text-purple-300">
                <Rocket size={17} />
                Creation
              </div>
            </div>

            <div className="absolute right-[2%] top-[12%] rounded-xl border border-cyan-400/20 bg-[#0c1425]/90 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                <Sparkles size={17} />
                Ideas
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="relative px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-7xl text-center">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-cyan-300">
            Who We Are
          </p>

          <h2 className="text-3xl font-bold sm:text-5xl">
            More Than Just a <span className="neon-text">Club</span>
          </h2>

          <p className="mx-auto mt-6 max-w-3xl leading-8 text-slate-400">
            TechWiz brings students together to explore technology,
            collaborate across domains, develop practical skills
            and create projects that make an impact.
          </p>
        </div>
      </section>

      {/* DOMAINS */}
      <section id="domains" className="px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-purple-300">
              Explore
            </p>
            <h2 className="text-3xl font-bold sm:text-5xl">
              Discover Your Domain
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Technology",
                description: "Explore development, emerging technologies and technical innovation.",
                icon: Code2,
              },
              {
                title: "Collaboration",
                description: "Work with talented members and build meaningful projects together.",
                icon: Users,
              },
              {
                title: "Growth",
                description: "Develop your skills, showcase your work and celebrate achievements.",
                icon: Trophy,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#0c1425] p-8 transition duration-300 hover:-translate-y-2 hover:border-cyan-400/40 hover:shadow-[0_0_35px_rgba(34,211,238,0.08)]"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                    <Icon size={28} />
                  </div>

                  <h3 className="text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-4 leading-7 text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMMUNITY CTA */}
      <section id="community" className="px-6 py-24">
        <div className="mx-auto max-w-5xl rounded-3xl border border-purple-400/20 bg-gradient-to-br from-purple-950/50 to-[#0b1424] px-7 py-16 text-center shadow-[0_0_60px_rgba(168,85,247,0.08)] sm:px-12">
          <Sparkles className="mx-auto mb-6 text-purple-300" size={34} />

          <h2 className="text-3xl font-bold sm:text-5xl">
            Ready to Build Something
            <span className="neon-text"> Amazing?</span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-slate-400">
            Join a community where ideas become projects,
            collaboration creates opportunities and innovation
            never stops.
          </p>

          <Link
            to="/signup"
            className="mt-9 inline-flex items-center gap-3 rounded-xl bg-cyan-400 px-7 py-4 font-bold text-[#050711] transition hover:-translate-y-1 hover:bg-cyan-300"
          >
            Join TechWiz
            <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <img
              src="/techwiz-logo.png"
              alt="TechWiz"
              className="h-9 w-9 rounded-full object-cover"
            />
            <span className="font-bold tracking-wide">TECHWIZ</span>
          </div>

          <p className="text-center text-sm text-slate-500">
            © {new Date().getFullYear()} TechWiz Club. Innovate. Create. Inspire.
          </p>
        </div>
      </footer>
    </main>
  );
}
