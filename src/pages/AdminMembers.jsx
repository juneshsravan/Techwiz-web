
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  ArrowLeft,
  Search,
  Users,
  ShieldCheck,
  UserCheck,
  Clock,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

export default function AdminMembers() {
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function verifyAdmin() {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      navigate("/login", { replace: true });
      return false;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      setError("Only administrators can access member management.");
      return false;
    }

    return true;
  }

  async function loadMembers() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const allowed = await verifyAdmin();

      if (!allowed) return;

      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, membership_status, created_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setMembers(data || []);
    } catch (err) {
      console.error("Member loading error:", err);
      setError(
        err.message ||
          "Could not load members. Check your Supabase RLS policies."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  async function updateMember(member, updates, successMessage) {
    setProcessingId(member.id);
    setError("");
    setMessage("");

    try {
      const allowed = await verifyAdmin();

      if (!allowed) return;

      const { error: updateError } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", member.id);

      if (updateError) throw updateError;

      setMessage(successMessage);
      await loadMembers();
    } catch (err) {
      console.error("Member update error:", err);
      setError(
        err.message ||
          "Unable to update member. Check your RLS policies."
      );
    } finally {
      setProcessingId(null);
    }
  }

  function approveMember(member) {
    updateMember(
      member,
      { membership_status: "approved" },
      `${member.full_name} has been approved.`
    );
  }

  function promoteToLead(member) {
    if (
      !window.confirm(
        `Assign ${member.full_name} the Lead role?`
      )
    ) {
      return;
    }

    updateMember(
      member,
      { role: "lead" },
      `${member.full_name} is now a Lead.`
    );
  }

  function removeLeadRole(member) {
    if (
      !window.confirm(
        `Remove the Lead role from ${member.full_name}?`
      )
    ) {
      return;
    }

    updateMember(
      member,
      { role: "member" },
      `${member.full_name} is now a Member.`
    );
  }

  const filteredMembers = members.filter((member) => {
    const query = search.toLowerCase();

    const matchesSearch =
      (member.full_name || "").toLowerCase().includes(query) ||
      (member.email || "").toLowerCase().includes(query);

    const matchesFilter =
      filter === "all" ||
      (filter === "pending" &&
        member.membership_status === "pending") ||
      (filter === "approved" &&
        member.membership_status === "approved") ||
      (filter === "leads" && member.role === "lead") ||
      (filter === "admins" && member.role === "admin");

    return matchesSearch && matchesFilter;
  });

  const pendingCount = members.filter(
    (member) => member.membership_status === "pending"
  ).length;

  const leadCount = members.filter(
    (member) => member.role === "lead"
  ).length;

  return (
    <div className="min-h-screen bg-[#050711] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => navigate("/admin")}
          className="mb-8 flex items-center gap-2 text-gray-400 hover:text-cyan-300"
        >
          <ArrowLeft size={18} />
          Back to Admin Dashboard
        </button>

        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-bold tracking-[0.2em] text-cyan-400">
              ADMINISTRATION
            </p>

            <h1 className="mt-3 text-3xl font-black md:text-4xl">
              Member Management
            </h1>

            <p className="mt-3 text-gray-400">
              Review applications and manage club roles.
            </p>
          </div>

          <button
            onClick={loadMembers}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 hover:border-cyan-400/40"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Profiles"
            value={members.length}
            icon={<Users />}
          />

          <StatCard
            title="Pending Applications"
            value={pendingCount}
            icon={<Clock />}
          />

          <StatCard
            title="Domain Leads"
            value={leadCount}
            icon={<UserCheck />}
          />
        </section>

        {error && (
          <div className="mt-6 flex gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-red-300">
            <AlertCircle className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-emerald-300">
            {message}
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0D1323] p-5 md:p-7">
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="absolute left-4 top-3.5 text-gray-500"
                size={19}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by member name or email..."
                className="w-full rounded-xl border border-white/10 bg-[#080D1B] py-3 pl-12 pr-4 outline-none focus:border-cyan-400"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#080D1B] px-4 py-3 outline-none focus:border-cyan-400"
            >
              <option value="all">All Profiles</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="leads">Leads</option>
              <option value="admins">Admins</option>
            </select>
          </div>

          <div className="mt-6 overflow-x-auto">
            {loading ? (
              <div className="py-16 text-center text-cyan-300">
                <RefreshCw className="mx-auto mb-3 animate-spin" />
                Loading members...
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                No matching members found.
              </div>
            ) : (
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b border-white/10 text-sm text-gray-500">
                    <th className="px-4 py-4">Member</th>
                    <th className="px-4 py-4">Role</th>
                    <th className="px-4 py-4">Membership</th>
                    <th className="px-4 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredMembers.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-white/5 last:border-0"
                    >
                      <td className="px-4 py-5">
                        <p className="font-semibold">
                          {member.full_name || "Unnamed Member"}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {member.email}
                        </p>
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            member.role === "admin"
                              ? "bg-purple-400/10 text-purple-300"
                              : member.role === "lead"
                              ? "bg-cyan-400/10 text-cyan-300"
                              : "bg-white/5 text-gray-300"
                          }`}
                        >
                          {member.role}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            member.membership_status === "approved"
                              ? "bg-emerald-400/10 text-emerald-300"
                              : "bg-yellow-400/10 text-yellow-300"
                          }`}
                        >
                          {member.membership_status}
                        </span>
                      </td>

                      <td className="px-4 py-5">
                        <div className="flex flex-wrap gap-2">
                          {member.membership_status === "pending" && (
                            <button
                              disabled={processingId === member.id}
                              onClick={() => approveMember(member)}
                              className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-black disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}

                          {member.role === "member" &&
                            member.membership_status === "approved" && (
                              <button
                                disabled={processingId === member.id}
                                onClick={() => promoteToLead(member)}
                                className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-black disabled:opacity-50"
                              >
                                Assign Lead
                              </button>
                            )}

                          {member.role === "lead" && (
                            <button
                              disabled={processingId === member.id}
                              onClick={() => removeLeadRole(member)}
                              className="rounded-lg border border-orange-400/30 px-3 py-2 text-xs text-orange-300 disabled:opacity-50"
                            >
                              Remove Lead
                            </button>
                          )}

                          {member.role === "admin" && (
                            <span className="flex items-center gap-1 text-xs text-purple-300">
                              <ShieldCheck size={15} />
                              Administrator
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <p className="mt-5 text-xs leading-6 text-gray-500">
            Showing {filteredMembers.length} of {members.length} profiles.
            Role changes are protected by Supabase policies and the
            database trigger.
          </p>
        </section>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1323] p-6">
      <div className="flex items-center justify-between text-cyan-300">
        {icon}
        <span className="text-sm text-gray-500">{title}</span>
      </div>

      <p className="mt-5 text-4xl font-black">{value}</p>
    </div>
  );
}
