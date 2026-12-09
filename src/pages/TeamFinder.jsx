
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  X,
  UserPlus,
  Filter,
  Briefcase,
} from "lucide-react";
import { supabase } from "../services/supabase";

function TeamFinder() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All Domains");
  const [selectedMember, setSelectedMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchMembers() {
      setLoading(true);
      setError("");

      try {
        const [profilesResult, detailsResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, avatar_url, bio"),

          supabase
            .from("member_details")
            .select("id, domains, skills"),
        ]);

        if (profilesResult.error) throw profilesResult.error;
        if (detailsResult.error) throw detailsResult.error;

        const detailsById = new Map(
          (detailsResult.data || []).map((details) => [
            details.id,
            details,
          ])
        );

        const formattedMembers = (profilesResult.data || []).map(
          (profile) => {
            const details = detailsById.get(profile.id);

            return {
              id: profile.id,
              name: profile.full_name || "TechWiz Member",
              avatar: profile.avatar_url || "",
              bio: profile.bio || "This member hasn't added a bio yet.",
              domains: details?.domains || [],
              skills: details?.skills || [],
            };
          }
        );

        setMembers(formattedMembers);
      } catch (err) {
        console.error("Error fetching team members:", err);
        setError(
          err.message || "Unable to load members. Please try again."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchMembers();
  }, []);

  const domains = useMemo(() => {
    const allDomains = members.flatMap((member) => member.domains);

    return [
      "All Domains",
      ...new Set(allDomains.filter(Boolean)),
    ];
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        member.name.toLowerCase().includes(searchText) ||
        member.bio.toLowerCase().includes(searchText) ||
        member.domains.some((domain) =>
          domain.toLowerCase().includes(searchText)
        ) ||
        member.skills.some((skill) =>
          skill.toLowerCase().includes(searchText)
        );

      const matchesDomain =
        selectedDomain === "All Domains" ||
        member.domains.includes(selectedDomain);

      return matchesSearch && matchesDomain;
    });
  }, [members, search, selectedDomain]);

  return (
    <div className="min-h-screen bg-[#050711] px-5 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-300">
            <Users size={16} />
            TechWiz Community
          </div>

          <h1 className="mb-4 text-4xl font-bold sm:text-5xl">
            Find Your <span className="text-cyan-400">Team</span>
          </h1>

          <p className="mx-auto max-w-2xl text-gray-400">
            Discover talented TechWiz members, connect with people who
            share your interests and build something amazing together.
          </p>
        </div>

        <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={19}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, domain or skill..."
                className="w-full rounded-xl border border-white/10 bg-[#0b1020] py-3 pl-12 pr-4 text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div className="relative">
              <Filter
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b1020] py-3 pl-12 pr-4 text-white outline-none focus:border-cyan-400"
              >
                {domains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">TechWiz Members</h2>
          <span className="text-sm text-gray-400">
            {filteredMembers.length} members found
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center text-cyan-300">
            Loading TechWiz members...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center">
            <p className="mb-4 text-red-300">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-xl bg-cyan-400 px-5 py-2 font-semibold text-black"
            >
              Try Again
            </button>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
            <Users className="mx-auto mb-4 text-gray-500" size={40} />
            <h3 className="mb-2 text-xl font-semibold">
              No members found
            </h3>
            <p className="text-gray-400">
              Try another search term or change your domain filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:-translate-y-1 hover:border-cyan-400/40"
              >
                <div className="mb-5 flex items-center gap-4">
                  {member.avatar ? (
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="h-14 w-14 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-xl font-bold text-black">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold">{member.name}</h3>
                    <p className="text-sm text-gray-400">
                      TechWiz Member
                    </p>
                  </div>
                </div>

                <div className="mb-4 flex items-center gap-2 text-sm text-gray-400">
                  <Briefcase size={15} />
                  {member.domains.length
                    ? member.domains.join(", ")
                    : "Domain not added"}
                </div>

                <div className="mb-5 flex min-h-8 flex-wrap gap-2">
                  {member.skills.length ? (
                    member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-gray-500">
                      No skills added yet
                    </span>
                  )}
                </div>

                <button
                  onClick={() => setSelectedMember(member)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400 hover:text-black"
                >
                  <UserPlus size={17} />
                  View Profile
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-cyan-400/30 bg-[#0b1020] p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Member Profile</h2>
              <button
                onClick={() => setSelectedMember(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X size={22} />
              </button>
            </div>

            <div className="mb-5 flex items-center gap-4">
              {selectedMember.avatar ? (
                <img
                  src={selectedMember.avatar}
                  alt={selectedMember.name}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-2xl font-bold text-black">
                  {selectedMember.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h3 className="text-xl font-semibold">
                  {selectedMember.name}
                </h3>
                <p className="text-gray-400">TechWiz Member</p>
              </div>
            </div>

            <p className="mb-5 leading-relaxed text-gray-300">
              {selectedMember.bio}
            </p>

            <p className="mb-2 text-sm font-semibold text-cyan-300">
              Domains
            </p>
            <div className="mb-5 flex flex-wrap gap-2">
              {selectedMember.domains.length ? (
                selectedMember.domains.map((domain) => (
                  <span
                    key={domain}
                    className="rounded-full bg-purple-400/10 px-3 py-1 text-sm text-purple-300"
                  >
                    {domain}
                  </span>
                ))
              ) : (
                <span className="text-sm text-gray-400">
                  No domains added yet
                </span>
              )}
            </div>

            <p className="mb-2 text-sm font-semibold text-cyan-300">
              Skills
            </p>
            <div className="mb-6 flex flex-wrap gap-2">
              {selectedMember.skills.length ? (
                selectedMember.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-cyan-400/10 px-3 py-1 text-sm text-cyan-300"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-sm text-gray-400">
                  No skills added yet
                </span>
              )}
            </div>

            <button
              onClick={() => setSelectedMember(null)}
              className="w-full rounded-xl bg-cyan-400 py-3 font-semibold text-black transition hover:bg-cyan-300"
            >
              Close Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamFinder;
