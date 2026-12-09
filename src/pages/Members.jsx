
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  Code2,
  MapPin,
  ArrowUpRight,
  X,
} from "lucide-react";
import { supabase } from "../services/supabase";

function Members() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("All");
  const [selectedMember, setSelectedMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMembers();
  }, []);

  async function fetchMembers() {
    setLoading(true);
    setError("");

    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url, bio");

    if (profileError) {
      console.error("Profiles error:", profileError);
      setError("Unable to load member profiles. Check your Supabase permissions.");
      setLoading(false);
      return;
    }

    const { data: details, error: detailsError } = await supabase
      .from("member_details")
      .select("id, domains, skills");

    if (detailsError) {
      console.error("Member details error:", detailsError);
      setError("Unable to load member skills. Check your Supabase permissions.");
      setLoading(false);
      return;
    }

    const detailsMap = new Map(
      (details || []).map((item) => [item.id, item])
    );

    const formattedMembers = (profiles || []).map((profile) => {
      const detail = detailsMap.get(profile.id);

      return {
        id: profile.id,
        name: profile.full_name || "TechWiz Member",
        email: profile.email || "",
        avatar_url: profile.avatar_url || "",
        bio: profile.bio || "This member hasn't added a bio yet.",
        skills: detail?.skills || [],
        domains: detail?.domains || [],
        domain: (detail?.domains || []).join(", ") || "TechWiz Member",
      };
    });

    setMembers(formattedMembers);
    setLoading(false);
  }

  const skills = useMemo(() => {
    return [
      "All",
      ...new Set(members.flatMap((member) => member.skills)),
    ];
  }, [members]);

  const domainCount = useMemo(() => {
    return new Set(
      members.flatMap((member) => member.domains)
    ).size;
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        member.name.toLowerCase().includes(searchText) ||
        member.bio.toLowerCase().includes(searchText) ||
        member.domain.toLowerCase().includes(searchText) ||
        member.skills.some((skill) =>
          skill.toLowerCase().includes(searchText)
        );

      const matchesSkill =
        selectedSkill === "All" ||
        member.skills.includes(selectedSkill);

      return matchesSearch && matchesSkill;
    });
  }, [members, search, selectedSkill]);

  function initials(name) {
    return name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    <main className="min-h-screen bg-[#050711] px-6 pb-20 pt-28 text-white">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-12">
          <p className="text-sm font-bold tracking-[0.3em] text-cyan-400">
            TECHWIZ COMMUNITY
          </p>

          <h1 className="mt-4 text-4xl font-black sm:text-6xl">
            Meet Our <span className="text-cyan-400">Members.</span>
          </h1>

          <p className="mt-5 max-w-2xl leading-8 text-gray-400">
            Discover talented students, connect with developers,
            explore different technical domains and grow together.
          </p>
        </div>

        {/* STATISTICS */}
        <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#0D1323] p-6">
            <Users className="text-cyan-400" size={28} />
            <h2 className="mt-4 text-3xl font-bold">
              {members.length}
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Registered Members
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1323] p-6">
            <Code2 className="text-purple-400" size={28} />
            <h2 className="mt-4 text-3xl font-bold">
              {skills.length - 1}
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Member Skills
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1323] p-6">
            <MapPin className="text-cyan-400" size={28} />
            <h2 className="mt-4 text-3xl font-bold">
              {domainCount}
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Technical Domains
            </p>
          </div>
        </div>

        {/* SEARCH */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/10 bg-[#0D1323] px-4 py-4">
            <Search className="text-cyan-400" size={20} />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, bio, skill or domain..."
              className="w-full bg-transparent text-white outline-none placeholder:text-gray-500"
            />
          </div>
        </div>

        {/* SKILL FILTER */}
        <div className="mb-10">
          <p className="mb-4 text-sm font-semibold text-gray-400">
            FILTER BY SKILLS
          </p>

          <div className="flex flex-wrap gap-3">
            {skills.map((skill) => (
              <button
                key={skill}
                onClick={() => setSelectedSkill(skill)}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  selectedSkill === skill
                    ? "border-cyan-400 bg-cyan-400 text-black"
                    : "border-white/10 bg-[#0D1323] text-gray-300 hover:border-cyan-400"
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        </div>

        {/* MEMBER COUNT */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            Community Members
          </h2>

          <p className="text-sm text-gray-400">
            {filteredMembers.length} results
          </p>
        </div>

        {/* LOADING / ERROR / MEMBER CARDS */}
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D1323] py-16 text-center text-gray-400">
            Loading members...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-[#0D1323] py-16 text-center">
            <p className="text-red-300">{error}</p>
            <button
              onClick={fetchMembers}
              className="mt-5 text-cyan-400"
            >
              Try again
            </button>
          </div>
        ) : filteredMembers.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                className="group rounded-2xl border border-white/10 bg-[#0D1323] p-7 transition duration-300 hover:-translate-y-2 hover:border-cyan-400/50"
              >
                <div className="flex items-center gap-4">
                  {member.avatar_url ? (
                    <img
                      src={member.avatar_url}
                      alt={member.name}
                      className="h-16 w-16 rounded-full border border-cyan-400/30 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-xl font-bold text-cyan-300">
                      {initials(member.name)}
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-bold">
                      {member.name}
                    </h3>

                    <p className="mt-1 text-sm text-cyan-400">
                      {member.domain}
                    </p>
                  </div>
                </div>

                <p className="mt-6 min-h-12 text-sm leading-6 text-gray-400">
                  {member.bio}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {member.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-purple-400/20 bg-purple-400/10 px-3 py-1 text-xs text-purple-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <button
                  onClick={() => setSelectedMember(member)}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/30 py-3 text-sm font-bold text-cyan-400 transition hover:bg-cyan-400 hover:text-black"
                >
                  View Profile
                  <ArrowUpRight size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#0D1323] py-16 text-center">
            <Users className="mx-auto text-gray-500" size={40} />
            <h3 className="mt-5 text-xl font-bold">
              No members found
            </h3>
            <p className="mt-2 text-gray-400">
              Try another search or skill filter.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setSelectedSkill("All");
              }}
              className="mt-5 text-cyan-400"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* PROFILE MODAL */}
        {selectedMember && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-5"
            onClick={() => setSelectedMember(null)}
          >
            <div
              className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-cyan-400/30 bg-[#0D1323] p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedMember(null)}
                className="absolute right-5 top-5 text-gray-400 hover:text-white"
                aria-label="Close profile"
              >
                <X size={22} />
              </button>

              {selectedMember.avatar_url ? (
                <img
                  src={selectedMember.avatar_url}
                  alt={selectedMember.name}
                  className="h-20 w-20 rounded-full border border-cyan-400/30 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-cyan-400/10 text-2xl font-bold text-cyan-300">
                  {initials(selectedMember.name)}
                </div>
              )}

              <h2 className="mt-5 text-2xl font-bold">
                {selectedMember.name}
              </h2>

              <p className="mt-2 text-cyan-400">
                {selectedMember.domain}
              </p>

              <p className="mt-5 text-sm leading-7 text-gray-400">
                {selectedMember.bio}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {selectedMember.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-purple-400/10 px-3 py-2 text-xs text-purple-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <p className="mt-12 text-center text-xs text-gray-600">
          TechWiz Community · Member Directory
        </p>
      </div>
    </main>
  );
}

export default Members;
