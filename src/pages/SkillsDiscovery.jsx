
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Code2,
  BrainCircuit,
  Palette,
  Database,
  Shield,
  Smartphone,
  Cloud,
  Sparkles,
  BookOpen,
  X,
  ArrowRight,
  Users,
} from "lucide-react";
import { supabase } from "../services/supabase";

const domainInfo = {
  "Web Development": {
    description: "Create modern websites and powerful web applications.",
    icon: Code2,
  },
  AIML: {
    description: "Explore artificial intelligence and machine learning.",
    icon: BrainCircuit,
  },
  "Artificial Intelligence": {
    description: "Explore intelligent systems and machine learning.",
    icon: BrainCircuit,
  },
  "UI / UX Design": {
    description: "Design attractive and user-friendly experiences.",
    icon: Palette,
  },
  Design: {
    description: "Create attractive and user-friendly digital experiences.",
    icon: Palette,
  },
  "Data Science": {
    description: "Discover insights using data and analytics.",
    icon: Database,
  },
  Cybersecurity: {
    description: "Understand digital security and ethical hacking.",
    icon: Shield,
  },
  "App Development": {
    description: "Build applications for mobile devices.",
    icon: Smartphone,
  },
  "Cloud Computing": {
    description: "Learn cloud platforms and infrastructure.",
    icon: Cloud,
  },
};

function SkillsDiscovery() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All Domains");
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchSkills() {
      setLoading(true);
      setError("");

      try {
        const [profilesResult, detailsResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, bio"),

          supabase
            .from("member_details")
            .select("id, domains, skills"),
        ]);

        if (profilesResult.error) throw profilesResult.error;
        if (detailsResult.error) throw detailsResult.error;

        const profilesById = new Map(
          (profilesResult.data || []).map((profile) => [
            profile.id,
            profile,
          ])
        );

        const formattedMembers = (detailsResult.data || []).map(
          (details) => {
            const profile = profilesById.get(details.id);

            return {
              id: details.id,
              name: profile?.full_name || "TechWiz Member",
              bio: profile?.bio || "No bio added yet.",
              domains: details.domains || [],
              skills: details.skills || [],
            };
          }
        );

        setMembers(formattedMembers);
      } catch (err) {
        console.error("Error loading skills:", err);
        setError(err.message || "Unable to load member skills.");
      } finally {
        setLoading(false);
      }
    }

    fetchSkills();
  }, []);

  const domains = useMemo(() => {
    return [
      "All Domains",
      ...new Set(members.flatMap((member) => member.domains)),
    ];
  }, [members]);

  const skills = useMemo(() => {
    const skillMap = new Map();

    members.forEach((member) => {
      member.skills.forEach((skill) => {
        const key = skill.trim().toLowerCase();
        if (!key) return;

        if (!skillMap.has(key)) {
          skillMap.set(key, {
            name: skill.trim(),
            members: [],
            domains: new Set(),
          });
        }

        const item = skillMap.get(key);

        if (!item.members.some((person) => person.id === member.id)) {
          item.members.push(member);
        }

        member.domains.forEach((domain) => item.domains.add(domain));
      });
    });

    return Array.from(skillMap.values()).map((skill) => ({
      ...skill,
      domains: Array.from(skill.domains),
    }));
  }, [members]);

  const filteredSkills = useMemo(() => {
    return skills.filter((skill) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        skill.name.toLowerCase().includes(searchText) ||
        skill.domains.some((domain) =>
          domain.toLowerCase().includes(searchText)
        ) ||
        skill.members.some((member) =>
          member.name.toLowerCase().includes(searchText)
        );

      const matchesDomain =
        selectedDomain === "All Domains" ||
        skill.domains.includes(selectedDomain);

      return matchesSearch && matchesDomain;
    });
  }, [skills, search, selectedDomain]);

  return (
    <main className="min-h-screen bg-[#050711] px-5 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="mb-14 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-400/10 px-4 py-2 text-sm text-purple-300">
            <Sparkles size={16} />
            TECHWIZ LEARNING COMMUNITY
          </div>

          <h1 className="text-4xl font-black sm:text-6xl">
            Discover Your <span className="text-cyan-400">Skills.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-gray-400">
            Explore the skills and technology domains of registered
            TechWiz members. Find people to learn and build with.
          </p>
        </section>

        <section className="mb-14 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-6">
            <Users className="mb-3 text-cyan-300" size={28} />
            <p className="text-3xl font-bold">{members.length}</p>
            <p className="mt-1 text-sm text-gray-400">
              Members with skill profiles
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-purple-400/5 p-6">
            <BookOpen className="mb-3 text-purple-300" size={28} />
            <p className="text-3xl font-bold">{skills.length}</p>
            <p className="mt-1 text-sm text-gray-400">
              Unique skills discovered
            </p>
          </div>
        </section>

        <section className="mb-16">
          <div className="mb-8">
            <p className="text-sm font-bold tracking-[0.25em] text-cyan-400">
              EXPLORE TECHNOLOGY
            </p>
            <h2 className="mt-3 text-3xl font-bold">Discover Domains</h2>
            <p className="mt-2 text-gray-400">
              Explore domains selected by TechWiz members.
            </p>
          </div>

          {loading ? (
            <p className="text-gray-400">Loading domains...</p>
          ) : domains.length <= 1 ? (
            <p className="rounded-xl border border-white/10 p-6 text-gray-400">
              No member domains have been added yet.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {domains.slice(1).map((domain) => {
                const info = domainInfo[domain] || {
                  description: "Explore this technology domain.",
                  icon: Code2,
                };
                const Icon = info.icon;
                const isSelected = selectedDomain === domain;
                const count = members.filter((member) =>
                  member.domains.includes(domain)
                ).length;

                return (
                  <button
                    key={domain}
                    onClick={() =>
                      setSelectedDomain(
                        isSelected ? "All Domains" : domain
                      )
                    }
                    className={`rounded-2xl border p-6 text-left transition duration-300 hover:-translate-y-1 ${
                      isSelected
                        ? "border-cyan-400 bg-cyan-400/10"
                        : "border-white/10 bg-[#0D1323] hover:border-cyan-400/40"
                    }`}
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <div className="rounded-xl bg-cyan-400/10 p-4 text-cyan-300">
                        <Icon size={28} />
                      </div>
                      <ArrowRight size={20} className="text-gray-500" />
                    </div>

                    <h3 className="text-lg font-bold">{domain}</h3>
                    <p className="mt-3 text-sm leading-6 text-gray-400">
                      {info.description}
                    </p>
                    <p className="mt-5 text-xs font-semibold text-cyan-300">
                      {count} member{count !== 1 ? "s" : ""}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="mb-8">
            <p className="text-sm font-bold tracking-[0.25em] text-cyan-400">
              BUILD YOUR EXPERTISE
            </p>
            <h2 className="mt-3 text-3xl font-bold">Community Skills</h2>
            <p className="mt-2 text-gray-400">
              Discover skills shared by registered members.
            </p>
          </div>

          <div className="mb-8 grid gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:grid-cols-2">
            <div className="relative">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skills or members..."
                className="w-full rounded-xl border border-white/10 bg-[#0b1020] py-3 pl-12 pr-4 text-white outline-none focus:border-cyan-400"
              />
            </div>

            <select
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0b1020] px-4 py-3 text-white outline-none focus:border-cyan-400"
            >
              {domains.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-6 flex items-center justify-between">
            <p className="font-semibold">Skills from Members</p>
            <span className="text-sm text-gray-400">
              {filteredSkills.length} skills found
            </span>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-white/10 p-12 text-center text-cyan-300">
              Loading community skills...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center text-red-300">
              {error}
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
              <BookOpen className="mx-auto mb-4 text-gray-500" size={40} />
              <h3 className="text-xl font-bold">No skills found</h3>
              <p className="mt-2 text-gray-400">
                Try another search or add skills to your member profile.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSkills.map((skill) => (
                <article
                  key={skill.name}
                  className="rounded-2xl border border-white/10 bg-[#0D1323] p-6 transition hover:-translate-y-1 hover:border-cyan-400/40"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                      {skill.domains[0] || "Technology"}
                    </span>
                    <span className="text-xs text-gray-400">
                      {skill.members.length} member
                      {skill.members.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold">{skill.name}</h3>

                  <p className="mt-3 min-h-12 text-sm text-gray-400">
                    Shared by TechWiz community members.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {skill.domains.map((domain) => (
                      <span
                        key={domain}
                        className="rounded-lg bg-white/5 px-2 py-1 text-xs text-gray-300"
                      >
                        {domain}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => setSelectedSkill(skill)}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400 hover:text-black"
                  >
                    View Members <ArrowRight size={16} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-20 rounded-3xl border border-purple-400/20 bg-gradient-to-r from-cyan-400/10 to-purple-500/10 px-7 py-12 text-center">
          <BookOpen className="mx-auto text-cyan-300" size={40} />
          <h2 className="mt-5 text-3xl font-black">
            Every Expert Starts as a Beginner.
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-gray-400">
            Keep learning, experiment with new technologies and
            collaborate with the TechWiz community.
          </p>
        </section>
      </div>

      {selectedSkill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"
          onClick={() => setSelectedSkill(null)}
        >
          <div
            className="my-auto w-full max-w-lg rounded-2xl border border-cyan-400/30 bg-[#0b1020] p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-cyan-300">Community Skill</p>
                <h2 className="mt-2 text-2xl font-bold">
                  {selectedSkill.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedSkill(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>

            <h3 className="mb-3 font-semibold text-cyan-300">
              Members with this skill
            </h3>

            <div className="space-y-3">
              {selectedSkill.members.map((member) => (
                <div
                  key={member.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <p className="font-semibold">{member.name}</p>
                  <p className="mt-1 text-sm text-gray-400">{member.bio}</p>
                  <p className="mt-2 text-xs text-cyan-300">
                    {member.domains.join(", ") || "No domain added"}
                  </p>
                </div>
              ))}
            </div>

            <button
              onClick={() => setSelectedSkill(null)}
              className="mt-6 w-full rounded-xl bg-cyan-400 py-3 font-semibold text-black hover:bg-cyan-300"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default SkillsDiscovery;
