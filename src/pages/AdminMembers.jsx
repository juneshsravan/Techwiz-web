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
  Trash2,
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

  function memberName(member) {
    return (
      member.full_name ||
      member.email ||
      "Unnamed Member"
    );
  }

  // VERIFY ADMIN ACCESS

  async function verifyAdmin() {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        navigate("/login", { replace: true });
        return false;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError) {
        throw profileError;
      }

      if (profile?.role !== "admin") {
        setError(
          "Only administrators can access member management."
        );
        return false;
      }

      return true;
    } catch (err) {
      console.error("Admin verification error:", err);

      setError(
        err.message || "Unable to verify administrator access."
      );

      return false;
    }
  }

  // LOAD MEMBERS

  async function loadMembers() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const allowed = await verifyAdmin();

      if (!allowed) {
        setMembers([]);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, membership_status, created_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      setMembers(data || []);
    } catch (err) {
      console.error("Member loading error:", err);

      setError(
        err.message || "Could not load members."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  // UPDATE MEMBER ROLE OR MEMBERSHIP

  async function updateMember(
    member,
    updates,
    successMessage
  ) {
    if (processingId !== null) return;

    if (member.role === "admin") {
      setError("Administrator accounts are protected.");
      return;
    }

    setProcessingId(member.id);
    setError("");
    setMessage("");

    try {
      const allowed = await verifyAdmin();

      if (!allowed) return;

      const { data, error: updateError } =
        await supabase
          .from("profiles")
          .update(updates)
          .eq("id", member.id)
          .select("id, role, membership_status")
          .single();

      if (updateError) {
        throw updateError;
      }

      if (!data) {
        throw new Error(
          "No member record was updated."
        );
      }

      if (
        updates.role &&
        data.role !== updates.role
      ) {
        throw new Error(
          "The database did not save the requested role."
        );
      }

      if (
        updates.membership_status &&
        data.membership_status !==
          updates.membership_status
      ) {
        throw new Error(
          "The database did not save the membership status."
        );
      }

      setMembers((previous) =>
        previous.map((item) =>
          item.id === member.id
            ? { ...item, ...data }
            : item
        )
      );

      setMessage(successMessage);
    } catch (err) {
      console.error("Member update error:", err);

      setError(
        [
          err.message || "Unable to update member.",
          err.details,
          err.hint,
          err.code ? `Error code: ${err.code}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      );
    } finally {
      setProcessingId(null);
    }
  }

  // APPROVE MEMBER

  function approveMember(member) {
    updateMember(
      member,
      { membership_status: "approved" },
      `${memberName(member)} has been approved.`
    );
  }

  // ASSIGN LEAD

  function promoteToLead(member) {
    if (
      member.role !== "member" ||
      member.membership_status !== "approved"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Assign ${memberName(member)} the Lead role?`
    );

    if (!confirmed) return;

    updateMember(
      member,
      { role: "lead" },
      `${memberName(member)} is now a Lead.`
    );
  }

  // REMOVE LEAD ROLE

  function removeLeadRole(member) {
    if (member.role !== "lead") return;

    const confirmed = window.confirm(
      `Remove the Lead role from ${memberName(member)}?`
    );

    if (!confirmed) return;

    updateMember(
      member,
      { role: "member" },
      `${memberName(member)} is now a Member.`
    );
  }

  // PERMANENTLY REMOVE MEMBER

  async function deleteMember(member) {
    if (processingId !== null) return;

    if (!["member", "lead"].includes(member.role)) {
      setError("This account cannot be removed.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently remove ${memberName(member)}?\n\n` +
        "Their login account, profile, member details " +
        "and event registrations will be deleted.\n\n" +
        "Existing events and announcements will be preserved.\n\n" +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    setProcessingId(member.id);
    setError("");
    setMessage("");

    try {
      const allowed = await verifyAdmin();

      if (!allowed) return;

      const { data, error: deleteError } =
        await supabase.functions.invoke(
          "delete-member",
          {
            body: {
              memberId: member.id,
            },
          }
        );

      if (deleteError) {
        let errorMessage = deleteError.message;

        if (deleteError.context) {
          try {
            const response =
              await deleteError.context.json();

            errorMessage =
              response.error ||
              response.message ||
              errorMessage;
          } catch {
            // Keep the original error message.
          }
        }

        throw new Error(errorMessage);
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "Member removal failed."
        );
      }

      setMembers((previous) =>
        previous.filter(
          (item) => item.id !== member.id
        )
      );

      setMessage(
        `${memberName(member)} has been permanently removed.`
      );
    } catch (err) {
      console.error("Member deletion error:", err);

      setError(
        err.message || "Unable to remove member."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // SEARCH AND FILTER

  const filteredMembers = members.filter((member) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      (member.full_name || "")
        .toLowerCase()
        .includes(query) ||
      (member.email || "")
        .toLowerCase()
        .includes(query);

    const matchesFilter =
      filter === "all" ||
      (filter === "pending" &&
        member.membership_status === "pending") ||
      (filter === "approved" &&
        member.membership_status === "approved") ||
      (filter === "leads" &&
        member.role === "lead") ||
      (filter === "admins" &&
        member.role === "admin");

    return matchesSearch && matchesFilter;
  });

  const pendingCount = members.filter(
    (member) =>
      member.membership_status === "pending"
  ).length;

  const leadCount = members.filter(
    (member) => member.role === "lead"
  ).length;

  const approvedCount = members.filter(
    (member) =>
      member.membership_status === "approved"
  ).length;

  // PAGE UI

  return (
    <div className="min-h-screen bg-[#050711] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-7xl">

        {/* TECHWIZ BRANDING */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-purple-400/60 bg-[#120d24] shadow-[0_0_22px_rgba(168,85,247,0.35)]">
              <img
                src="/techwiz-logo.png"
                alt="TechWiz official logo"
                className="h-full w-full rounded-full object-contain p-1"
              />
            </div>

            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-white">
                TECHWIZ
              </h2>

              <p className="mt-1 text-xs font-semibold tracking-wide text-cyan-300">
                Build · Collaborate · Innovate
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/admin")}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
          >
            <ArrowLeft size={18} />
            Back to Admin Dashboard
          </button>
        </div>

        {/* HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-bold tracking-[0.2em] text-cyan-400">
              ADMINISTRATION
            </p>

            <h1 className="mt-3 text-3xl font-black md:text-4xl">
              Member Management
            </h1>

            <p className="mt-3 text-gray-400">
              Review applications, manage club roles
              and remove member accounts.
            </p>
          </div>

          <button
            onClick={loadMembers}
            disabled={
              loading || processingId !== null
            }
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 transition hover:border-cyan-400/40 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                loading ? "animate-spin" : ""
              }
            />
            Refresh
          </button>
        </header>

        {/* STATISTICS */}

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Profiles"
            value={members.length}
            icon={<Users />}
          />

          <StatCard
            title="Approved Members"
            value={approvedCount}
            icon={<ShieldCheck />}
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

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-red-300"
          >
            <AlertCircle className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* SUCCESS MESSAGE */}

        {message && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-emerald-300"
          >
            {message}
          </div>
        )}

        {/* MEMBER MANAGEMENT */}

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#0D1323] p-5 md:p-7">

          {/* SEARCH AND FILTER */}

          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="absolute left-4 top-3.5 text-gray-500"
                size={19}
              />

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search by member name or email..."
                className="w-full rounded-xl border border-white/10 bg-[#080D1B] py-3 pl-12 pr-4 text-white outline-none transition placeholder:text-gray-500 focus:border-cyan-400"
              />
            </div>

            <select
              value={filter}
              onChange={(e) =>
                setFilter(e.target.value)
              }
              className="rounded-xl border border-white/10 bg-[#080D1B] px-4 py-3 text-white outline-none transition focus:border-cyan-400"
            >
              <option value="all">All Profiles</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="leads">Leads</option>
              <option value="admins">Admins</option>
            </select>
          </div>

          {/* MEMBERS TABLE */}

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
              <table className="w-full min-w-[950px] text-left">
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
                      className="border-b border-white/5 last:border-0 transition hover:bg-white/[0.02]"
                    >
                      {/* MEMBER INFORMATION */}

                      <td className="px-4 py-5">
                        <p className="font-semibold">
                          {memberName(member)}
                        </p>

                        {member.email && (
                          <p className="mt-1 text-sm text-gray-500">
                            {member.email}
                          </p>
                        )}
                      </td>

                      {/* ROLE */}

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
                          {member.role || "member"}
                        </span>
                      </td>

                      {/* MEMBERSHIP STATUS */}

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            member.membership_status ===
                            "approved"
                              ? "bg-emerald-400/10 text-emerald-300"
                              : "bg-yellow-400/10 text-yellow-300"
                          }`}
                        >
                          {member.membership_status || "unknown"}
                        </span>
                      </td>

                      {/* ACTION BUTTONS */}

                      <td className="px-4 py-5">
                        <div className="flex flex-wrap items-center gap-2">

                          {/* APPROVE */}

                          {member.role !== "admin" &&
                            member.membership_status ===
                              "pending" && (
                              <button
                                disabled={
                                  processingId !== null
                                }
                                onClick={() =>
                                  approveMember(member)
                                }
                                className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-black transition hover:bg-emerald-300 disabled:opacity-50"
                              >
                                Approve
                              </button>
                            )}

                          {/* ASSIGN LEAD */}

                          {member.role === "member" &&
                            member.membership_status ===
                              "approved" && (
                              <button
                                disabled={
                                  processingId !== null
                                }
                                onClick={() =>
                                  promoteToLead(member)
                                }
                                className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50"
                              >
                                Assign Lead
                              </button>
                            )}

                          {/* REMOVE LEAD */}

                          {member.role === "lead" && (
                            <button
                              disabled={
                                processingId !== null
                              }
                              onClick={() =>
                                removeLeadRole(member)
                              }
                              className="rounded-lg border border-orange-400/30 px-3 py-2 text-xs font-bold text-orange-300 transition hover:bg-orange-400/10 disabled:opacity-50"
                            >
                              Remove Lead
                            </button>
                          )}

                          {/* REMOVE MEMBER */}

                          {["member", "lead"].includes(
                            member.role
                          ) && (
                            <button
                              disabled={
                                processingId !== null
                              }
                              onClick={() =>
                                deleteMember(member)
                              }
                              className="flex items-center gap-2 rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
                            >
                              <Trash2 size={14} />
                              Remove Member
                            </button>
                          )}

                          {/* ADMIN PROTECTION */}

                          {member.role === "admin" && (
                            <span className="flex items-center gap-1 text-xs text-purple-300">
                              <ShieldCheck size={15} />
                              Administrator
                            </span>
                          )}

                          {/* PROCESSING STATUS */}

                          {processingId === member.id && (
                            <span className="flex items-center gap-1 text-xs text-cyan-300">
                              <RefreshCw
                                size={14}
                                className="animate-spin"
                              />
                              Processing...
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
            Showing {filteredMembers.length} of{" "}
            {members.length} profiles. Member
            management requires administrator
            permissions.
          </p>
        </section>

        {/* SECURITY INFORMATION */}

        <section className="mt-6 rounded-2xl border border-cyan-400/10 bg-cyan-400/5 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="shrink-0 text-cyan-300"
              size={24}
            />

            <div>
              <h3 className="font-bold text-cyan-300">
                Secure Member Management
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-400">
                Administrator accounts are protected.
                Removing a member permanently deletes
                their authentication account and
                associated membership information.
                Existing events and announcements
                are preserved.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

// STATISTICS CARD

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1323] p-6 transition hover:border-cyan-400/30">
      <div className="flex items-center justify-between text-cyan-300">
        {icon}

        <span className="text-sm text-gray-500">
          {title}
        </span>
      </div>

      <p className="mt-5 text-4xl font-black">
        {value}
      </p>
    </div>
  );
}