
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

import {
  ArrowLeft,
  ClipboardList,
  Users,
  UserCheck,
  UserX,
  Search,
  Download,
  RefreshCw,
  CalendarDays,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

function ManageRegistrations() {
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState([]);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please log in to continue.");
      }

      const { data: userRole, error: roleError } =
        await supabase.rpc("get_my_role");

      if (roleError) throw roleError;

      setRole(userRole);

      if (userRole !== "admin") {
        setRegistrations([]);
        return;
      }

      await fetchRegistrations();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from("event_registrations")
      .select(`
        id,
        event_id,
        user_id,
        registered_at,
        status,
        events (
          title,
          event_date,
          venue
        )
      `)
      .order("registered_at", { ascending: false });

    if (error) throw error;

    const records = data || [];

    const userIds = [
      ...new Set(records.map((item) => item.user_id)),
    ];

    let profiles = [];

    if (userIds.length > 0) {
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);

      if (profileError) throw profileError;

      profiles = profileData || [];
    }

    const profileMap = new Map(
      profiles.map((profile) => [profile.id, profile])
    );

    const mergedData = records.map((item) => ({
      ...item,
      profile: profileMap.get(item.user_id) || null,
    }));

    setRegistrations(mergedData);
  };

  const refreshRegistrations = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await checkAccess();
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (item) => {
    if (role !== "admin") return;

    const newStatus =
      item.status === "registered"
        ? "cancelled"
        : "registered";

    const memberName =
      item.profile?.full_name ||
      item.profile?.email ||
      item.user_id;

    const confirmed = window.confirm(
      newStatus === "cancelled"
        ? `Cancel registration for ${memberName}?`
        : `Restore registration for ${memberName}?`
    );

    if (!confirmed) return;

    setUpdatingId(item.id);
    setError("");
    setSuccess("");

    try {
      const { data, error } = await supabase
        .from("event_registrations")
        .update({ status: newStatus })
        .eq("id", item.id)
        .select("id, status")
        .single();

      if (error) throw error;

      setRegistrations((previous) =>
        previous.map((registration) =>
          registration.id === data.id
            ? { ...registration, status: data.status }
            : registration
        )
      );

      setSuccess(
        newStatus === "cancelled"
          ? "Registration cancelled successfully."
          : "Registration restored successfully."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const totalRegistrations = registrations.length;

  const registeredCount = registrations.filter(
    (item) => item.status === "registered"
  ).length;

  const cancelledCount = registrations.filter(
    (item) => item.status === "cancelled"
  ).length;

  const eventOptions = [
    ...new Map(
      registrations.map((item) => [
        item.event_id,
        {
          id: item.event_id,
          title: item.events?.title || "Unknown Event",
        },
      ])
    ).values(),
  ];

  const filteredRegistrations = registrations.filter(
    (item) => {
      const query = search.trim().toLowerCase();

      const searchableText = [
        item.profile?.full_name,
        item.profile?.email,
        item.events?.title,
        item.user_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        searchableText.includes(query) &&
        (eventFilter === "all" ||
          item.event_id === eventFilter) &&
        (statusFilter === "all" ||
          item.status === statusFilter)
      );
    }
  );

  const formatDate = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const exportCSV = () => {
    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection.
      if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Member Name",
      "Email",
      "Member ID",
      "Event",
      "Venue",
      "Event Date",
      "Registration Date",
      "Status",
    ];

    const rows = filteredRegistrations.map((item) => [
      item.profile?.full_name || "Unknown Member",
      item.profile?.email || "",
      item.user_id,
      item.events?.title || "",
      item.events?.venue || "",
      formatDate(item.events?.event_date),
      formatDate(item.registered_at),
      item.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "techwiz-registrations.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const stats = [
    {
      label: "Total Registrations",
      value: totalRegistrations,
      icon: ClipboardList,
      color: "text-purple-300",
      background: "bg-purple-500/15",
      border: "border-purple-500/30",
    },
    {
      label: "Registered Members",
      value: registeredCount,
      icon: UserCheck,
      color: "text-emerald-300",
      background: "bg-emerald-500/15",
      border: "border-emerald-500/30",
    },
    {
      label: "Cancelled",
      value: cancelledCount,
      icon: UserX,
      color: "text-rose-300",
      background: "bg-rose-500/15",
      border: "border-rose-500/30",
    },
    {
      label: "Events With Registrations",
      value: eventOptions.length,
      icon: CalendarDays,
      color: "text-cyan-300",
      background: "bg-cyan-500/15",
      border: "border-cyan-500/30",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080914] text-white flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 h-9 w-9 animate-spin text-purple-400" />
          <p className="text-slate-400">
            Loading registrations...
          </p>
        </div>
      </div>
    );
  }

  if (role !== "admin") {
    return (
      <div className="min-h-screen bg-[#080914] text-white flex items-center justify-center p-6">
        <div className="max-w-md text-center rounded-2xl border border-purple-500/30 bg-[#111526] p-10">
          <ShieldCheck className="mx-auto mb-5 h-12 w-12 text-purple-400" />

          <h1 className="text-2xl font-bold">
            Access Restricted
          </h1>

          <p className="mt-3 text-slate-400">
            {error ||
              "Only administrators can access this page."}
          </p>

          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-xl bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-500"
          >
            Back to Website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080914] text-white">
      <div className="mx-auto max-w-[1600px] px-4 py-8 md:px-10">

        {/* Back button */}
        <button
          onClick={() => navigate("/admin")}
          className="mb-8 flex items-center gap-2 text-sm text-purple-300 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Admin Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-purple-300">
              <ShieldCheck size={17} />
              ADMIN MANAGEMENT
            </div>

            <h1 className="text-3xl font-bold md:text-5xl">
              Manage{" "}
              <span className="bg-gradient-to-r from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">
                Registrations
              </span>
            </h1>

            <p className="mt-3 text-slate-400">
              Monitor and manage TechWiz event participants.
            </p>
          </div>

          <button
            onClick={refreshRegistrations}
            className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-5 py-3 text-purple-300 hover:bg-purple-500/20"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className={`rounded-2xl border ${stat.border} bg-gradient-to-br from-[#18152c] to-[#101422] p-6`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`rounded-xl p-4 ${stat.background} ${stat.color}`}
                  >
                    <Icon size={26} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-300">
                      {stat.label}
                    </p>

                    <h2 className="mt-1 text-4xl font-bold">
                      {stat.value}
                    </h2>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
            <CheckCircle2 size={20} />
            {success}
          </div>
        )}

        {/* Registration panel */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#101422] p-4 md:p-6">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="flex items-center gap-3 text-xl font-bold">
              <Users className="text-purple-400" />
              Event Participants
            </h2>

            <button
              onClick={exportCSV}
              disabled={filteredRegistrations.length === 0}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold hover:opacity-90 disabled:opacity-40"
            >
              <Download size={17} />
              Export CSV
            </button>
          </div>

          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 gap-3 lg:grid-cols-[2fr_1fr_1fr]">

            <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-[#0b101d] px-4">
              <Search size={20} className="text-slate-400" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search member, email or event..."
                className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="rounded-xl border border-slate-700 bg-[#0b101d] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="all">All Events</option>

              {eventOptions.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-700 bg-[#0b101d] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="registered">Registered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Table */}
          {filteredRegistrations.length === 0 ? (
            <div className="py-16 text-center">
              <ClipboardList
                size={48}
                className="mx-auto mb-4 text-slate-600"
              />

              <h3 className="text-lg font-semibold">
                No registrations found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {error
                  ? "Unable to load registration records."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b border-slate-700/60 text-sm text-slate-400">
                    <th className="px-4 py-4">Member</th>
                    <th className="px-4 py-4">Event</th>
                    <th className="px-4 py-4">
                      Registration Date
                    </th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRegistrations.map((item) => {
                    const name =
                      item.profile?.full_name ||
                      item.profile?.email ||
                      "Unknown Member";

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-slate-800 transition hover:bg-purple-500/5"
                      >
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/15 font-bold text-purple-300">
                              {name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <p className="font-semibold">
                                {name}
                              </p>

                              <p className="mt-1 break-all text-xs text-slate-400">
                                {item.profile?.email ||
                                  item.user_id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-5">
                          <p className="font-medium">
                            {item.events?.title ||
                              "Event unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {item.events?.venue ||
                              "Venue not specified"}
                          </p>
                        </td>

                        <td className="px-4 py-5 text-sm text-slate-300">
                          {formatDate(item.registered_at)}
                        </td>

                        <td className="px-4 py-5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              item.status === "registered"
                                ? "bg-emerald-500/10 text-emerald-300"
                                : "bg-rose-500/10 text-rose-300"
                            }`}
                          >
                            {item.status === "registered"
                              ? "Registered"
                              : "Cancelled"}
                          </span>
                        </td>

                        <td className="px-4 py-5">
                          <button
                            disabled={updatingId !== null}
                            onClick={() => updateStatus(item)}
                            className={`whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                              item.status === "registered"
                                ? "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                            }`}
                          >
                            {updatingId === item.id
                              ? "Updating..."
                              : item.status === "registered"
                                ? "Cancel Registration"
                                : "Restore Registration"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-6 text-sm text-slate-500">
            Showing {filteredRegistrations.length} of{" "}
            {totalRegistrations} registrations.
            Administrator access only.
          </p>
        </div>

        <div className="mt-8 text-center text-xs text-slate-600">
          TechWiz Club • Admin Registration Management
        </div>
      </div>
    </div>
  );
}

export default ManageRegistrations;
