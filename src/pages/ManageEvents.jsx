import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

import {
  ArrowLeft,
  CalendarDays,
  CalendarCheck,
  Clock,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Ban,
  MapPin,
  Link2,
  Image,
  X,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  Save,
} from "lucide-react";

const emptyForm = {
  title: "",
  description: "",
  event_date: "",
  venue: "",
  registration_deadline: "",
  registration_link: "",
  image_url: "",
  status: "upcoming",
};

const statusStyles = {
  upcoming: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  ongoing: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  completed: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/30",
};

const inputClass =
  "w-full rounded-xl border border-purple-500/20 bg-[#0b0b18] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-purple-500";

const panelClass =
  "rounded-2xl border border-purple-500/20 bg-[#111020] p-6";

function toLocalDate(value) {
  if (!value) return "";

  const date = new Date(value);

  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 16);
}

function safeUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value);

    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export default function ManageEvents() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [role, setRole] = useState(null);
  const [allowed, setAllowed] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    setLoading(true);
    setError("");

    try {
      const { data, error: authError } =
        await supabase.auth.getUser();

      if (authError || !data.user) {
        throw new Error("Please log in to manage events.");
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, membership_status")
          .eq("id", data.user.id)
          .single();

      if (profileError) throw profileError;

      setRole(profile.role);

      const canManage =
        profile.role === "admin" ||
        (
          profile.role === "lead" &&
          profile.membership_status === "approved"
        );

      setAllowed(canManage);

      if (canManage) {
        await fetchEvents();
      }
    } catch (err) {
      setError(err.message);
      setAllowed(false);
    } finally {
      setLoading(false);
    }
  }

  async function fetchEvents() {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setEvents(data || []);
  }

  function handleChange(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  function openCreateForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!allowed || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (!form.title.trim()) {
        throw new Error("Please enter an event title.");
      }

      if (
        form.registration_deadline &&
        new Date(form.registration_deadline) >
          new Date(form.event_date)
      ) {
        throw new Error(
          "Registration deadline cannot be after the event date."
        );
      }

      if (
        form.registration_link.trim() &&
        !safeUrl(form.registration_link.trim())
      ) {
        throw new Error(
          "Enter a valid HTTPS registration link."
        );
      }

      if (
        form.image_url.trim() &&
        !safeUrl(form.image_url.trim())
      ) {
        throw new Error(
          "Enter a valid HTTPS image URL."
        );
      }

      const eventData = {
        title: form.title.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        event_date: new Date(
          form.event_date
        ).toISOString(),

        registration_deadline:
          form.registration_deadline
            ? new Date(
                form.registration_deadline
              ).toISOString()
            : null,

        registration_link:
          form.registration_link.trim() || null,

        image_url:
          form.image_url.trim() || null,

        status: form.status,
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("events")
          .update(eventData)
          .eq("id", editingId)
          .select("id")
          .single();
      } else {
        const { data, error: authError } =
          await supabase.auth.getUser();

        if (authError || !data.user) {
          throw new Error("Please log in again.");
        }

        result = await supabase
          .from("events")
          .insert({
            ...eventData,
            created_by: data.user.id,
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      setSuccess(
        editingId
          ? "Event updated successfully!"
          : "Event created successfully!"
      );

      closeForm();
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(event) {
    setEditingId(event.id);

    setForm({
      title: event.title || "",
      description: event.description || "",
      venue: event.venue || "",
      event_date: toLocalDate(event.event_date),
      registration_deadline: toLocalDate(
        event.registration_deadline
      ),
      registration_link: event.registration_link || "",
      image_url: event.image_url || "",
      status: event.status || "upcoming",
    });

    setShowForm(true);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleCancel(event) {
    if (!allowed || saving) return;

    if (
      !window.confirm(
        `Cancel "${event.title}"?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("events")
        .update({ status: "cancelled" })
        .eq("id", event.id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === event.id) {
        closeForm();
      }

      setSuccess("Event cancelled successfully!");
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(event) {
    if (role !== "admin" || saving) return;

    const confirmed = window.confirm(
      `Permanently delete "${event.title}"?\n\n` +
      "Related registrations may also be deleted. " +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", event.id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === event.id) {
        closeForm();
      }

      setSuccess("Event deleted successfully!");
      await fetchEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredEvents = events.filter((event) => {
    const text = [
      event.title,
      event.description,
      event.venue,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = text.includes(
      search.toLowerCase()
    );

    const matchesStatus =
      filter === "all" || event.status === filter;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Total Events",
      value: events.length,
      icon: CalendarDays,
      color: "text-purple-400",
      background: "bg-purple-500/10",
      border: "border-purple-500/30",
    },
    {
      label: "Upcoming",
      value: events.filter(
        (e) => e.status === "upcoming"
      ).length,
      icon: CalendarDays,
      color: "text-cyan-400",
      background: "bg-cyan-500/10",
      border: "border-cyan-500/30",
    },
    {
      label: "Ongoing",
      value: events.filter(
        (e) => e.status === "ongoing"
      ).length,
      icon: Clock,
      color: "text-blue-400",
      background: "bg-blue-500/10",
      border: "border-blue-500/30",
    },
    {
      label: "Completed",
      value: events.filter(
        (e) => e.status === "completed"
      ).length,
      icon: CalendarCheck,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
      border: "border-emerald-500/30",
    },
    {
      label: "Cancelled",
      value: events.filter(
        (e) => e.status === "cancelled"
      ).length,
      icon: Ban,
      color: "text-red-400",
      background: "bg-red-500/10",
      border: "border-red-500/30",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080713] flex items-center justify-center text-purple-400">
        <RefreshCw className="animate-spin mr-3" />
        Loading Event Management...
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#080713] flex items-center justify-center p-6">
        <div className={`${panelClass} max-w-md text-center`}>
          <ShieldCheck
            size={55}
            className="mx-auto mb-5 text-purple-400"
          />

          <h1 className="text-2xl font-bold text-white">
            Access Restricted
          </h1>

          <p className="mt-4 text-slate-400">
            {error ||
              "Only administrators and approved leads can manage events."}
          </p>

          <button
            onClick={() => navigate("/dashboard")}
            className="mt-6 rounded-xl bg-purple-600 px-5 py-3 text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080713] text-white">

      <div className="mx-auto max-w-[1600px] px-5 py-8 md:px-10">

        {/* HEADER */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">

          <div>
            <button
              onClick={() =>
                navigate(
                  role === "admin"
                    ? "/admin"
                    : "/dashboard"
                )
              }
              className="mb-5 flex items-center gap-2 text-purple-300 hover:text-white"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-4">
              <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4">
                <CalendarDays
                  size={30}
                  className="text-purple-400"
                />
              </div>

              <div>
                <h1 className="text-3xl font-bold md:text-4xl">
                  Event{" "}
                  <span className="bg-gradient-to-r from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">
                    Management
                  </span>
                </h1>

                <p className="mt-2 text-slate-400">
                  Create, update and manage TechWiz Club events.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={openCreateForm}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-6 py-3 font-semibold shadow-lg shadow-purple-900/30 hover:brightness-110 disabled:opacity-50"
          >
            <Plus size={20} />
            Create Event
          </button>

        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">

          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className={`rounded-2xl border ${stat.border} ${stat.background} p-5`}
              >
                <div className="flex items-center gap-4">
                  <div className={`rounded-xl bg-white/5 p-3 ${stat.color}`}>
                    <Icon size={24} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">
                      {stat.label}
                    </p>

                    <h2 className="mt-1 text-3xl font-bold">
                      {stat.value}
                    </h2>
                  </div>
                </div>
              </div>
            );
          })}

        </div>

        {/* MESSAGES */}

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
          >
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300"
          >
            <CheckCircle2 size={20} />
            {success}
          </div>
        )}

        {/* CREATE AND EDIT FORM */}

        {showForm && (
          <div className={`${panelClass} mb-8`}>

            <div className="mb-6 flex items-center justify-between">

              <h2 className="flex items-center gap-3 text-2xl font-bold">
                {editingId ? (
                  <Pencil className="text-purple-400" />
                ) : (
                  <Plus className="text-purple-400" />
                )}

                {editingId
                  ? "Edit Event"
                  : "Create New Event"}
              </h2>

              <button
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10"
              >
                <X size={22} />
              </button>

            </div>

            <form
              onSubmit={handleSubmit}
              className="grid gap-5 md:grid-cols-2"
            >

              <label className="space-y-2">
                <span className="text-sm text-slate-300">
                  Event Title *
                </span>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter event title"
                  required
                  maxLength={150}
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm text-slate-300">
                  Venue
                </span>

                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Seminar Hall / Online"
                />
              </label>

              <label className="space-y-2 md:col-span-2">
                <span className="text-sm text-slate-300">
                  Description
                </span>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className={inputClass}
                  rows={4}
                  placeholder="Describe the event..."
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm text-slate-300">
                  Event Date and Time *
                </span>

                <input
                  type="datetime-local"
                  name="event_date"
                  value={form.event_date}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  style={{ colorScheme: "dark" }}
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm text-slate-300">
                  Registration Deadline
                </span>

                <input
                  type="datetime-local"
                  name="registration_deadline"
                  value={form.registration_deadline}
                  onChange={handleChange}
                  className={inputClass}
                  style={{ colorScheme: "dark" }}
                />
              </label>

              <label className="space-y-2">
                <span className="flex items-center gap-2 text-sm text-slate-300">
                  <Link2 size={16} />
                  Google Forms Registration Link
                </span>

                <input
                  type="url"
                  name="registration_link"
                  value={form.registration_link}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="https://forms.gle/..."
                />
              </label>

              <label className="space-y-2">
                <span className="flex items-center gap-2 text-sm text-slate-300">
                  <Image size={16} />
                  Event Poster URL
                </span>

                <input
                  type="url"
                  name="image_url"
                  value={form.image_url}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="https://example.com/poster.jpg"
                />
              </label>

              {safeUrl(form.image_url) && (
                <div className="md:col-span-2">
                  <p className="mb-2 text-sm text-slate-400">
                    Poster Preview
                  </p>

                  <img
                    src={safeUrl(form.image_url)}
                    alt="Event poster preview"
                    className="max-h-56 rounded-xl border border-purple-500/20 object-contain"
                  />
                </div>
              )}

              <label className="space-y-2">
                <span className="text-sm text-slate-300">
                  Event Status
                </span>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="upcoming">
                    Upcoming
                  </option>

                  <option value="ongoing">
                    Ongoing
                  </option>

                  <option value="completed">
                    Completed
                  </option>

                  <option value="cancelled">
                    Cancelled
                  </option>
                </select>
              </label>

              <div className="flex flex-wrap gap-3 md:col-span-2">

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-500 disabled:opacity-50"
                >
                  <Save size={18} />

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Event"
                      : "Create Event"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-700 px-6 py-3 text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

              </div>

            </form>
          </div>
        )}

        {/* SEARCH AND FILTER */}

        <div className={`${panelClass} mb-6`}>

          <div className="flex flex-wrap gap-4">

            <div className="relative min-w-[220px] flex-1">

              <Search
                size={20}
                className="absolute left-4 top-3.5 text-slate-500"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events by title, venue or description..."
                className={`${inputClass} pl-12`}
              />

            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`${inputClass} md:w-48`}
              aria-label="Filter event status"
            >
              <option value="all">All Status</option>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <button
              onClick={fetchEvents}
              disabled={saving}
              aria-label="Refresh events"
              className="rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-purple-300 hover:bg-purple-500/20"
            >
              <RefreshCw size={20} />
            </button>

          </div>

        </div>

        {/* EVENT LIST */}

        <div className="mb-5 flex items-center justify-between">

          <h2 className="text-2xl font-bold">
            All Events
          </h2>

          <span className="text-sm text-slate-400">
            Showing {filteredEvents.length} of {events.length} events
          </span>

        </div>

        {filteredEvents.length === 0 ? (

          <div className={`${panelClass} py-16 text-center`}>

            <CalendarDays
              size={50}
              className="mx-auto mb-4 text-purple-400"
            />

            <h3 className="text-xl font-semibold">
              No events found
            </h3>

            <p className="mt-2 text-slate-400">
              Create an event or change your search filters.
            </p>

          </div>

        ) : (

          <div className="grid gap-5">

            {filteredEvents.map((event) => (

              <div
                key={event.id}
                className="rounded-2xl border border-purple-500/20 bg-gradient-to-r from-[#151025] to-[#10101c] p-5 transition hover:border-purple-500/50"
              >

                <div className="flex flex-col gap-5 lg:flex-row lg:items-center">

                  {/* EVENT IMAGE */}

                  {safeUrl(event.image_url) ? (

                    <img
                      src={safeUrl(event.image_url)}
                      alt={event.title}
                      className="h-40 w-full rounded-xl object-cover lg:h-36 lg:w-48"
                      loading="lazy"
                    />

                  ) : (

                    <div className="flex h-36 w-full shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-900/40 to-blue-900/30 lg:w-48">

                      <CalendarDays
                        size={48}
                        className="text-purple-400"
                      />

                    </div>

                  )}

                  {/* EVENT DETAILS */}

                  <div className="min-w-0 flex-1">

                    <div className="mb-3 flex flex-wrap items-center gap-3">

                      <h3 className="break-words text-xl font-bold">
                        {event.title}
                      </h3>

                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                          statusStyles[event.status] ||
                          "border-slate-600 text-slate-300"
                        }`}
                      >
                        {event.status}
                      </span>

                    </div>

                    <p className="mb-4 break-words text-sm text-slate-400">
                      {event.description ||
                        "No description provided."}
                    </p>

                    <div className="space-y-2 text-sm text-slate-300">

                      <p className="flex items-center gap-2">

                        <CalendarDays
                          size={16}
                          className="text-purple-400"
                        />

                        {new Date(
                          event.event_date
                        ).toLocaleString("en-IN")}

                      </p>

                      <p className="flex items-center gap-2">

                        <MapPin
                          size={16}
                          className="text-purple-400"
                        />

                        {event.venue || "Venue not specified"}

                      </p>

                      {event.registration_deadline && (

                        <p className="flex items-center gap-2">

                          <Clock
                            size={16}
                            className="text-amber-400"
                          />

                          Deadline:{" "}

                          {new Date(
                            event.registration_deadline
                          ).toLocaleString("en-IN")}

                        </p>

                      )}

                      {safeUrl(event.registration_link) && (

                        <a
                          href={safeUrl(event.registration_link)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex w-fit items-center gap-2 text-cyan-400 hover:text-cyan-300"
                        >

                          <Link2 size={16} />

                          Registration Form

                          <ExternalLink size={14} />

                        </a>

                      )}

                    </div>

                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="flex flex-wrap gap-2">

                    <button
                      onClick={() => handleEdit(event)}
                      disabled={saving}
                      className="flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/20"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    {["upcoming", "ongoing"].includes(
                      event.status
                    ) && (

                      <button
                        onClick={() => handleCancel(event)}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500/20"
                      >
                        <Ban size={16} />
                        Cancel Event
                      </button>

                    )}

                    {role === "admin" && (

                      <button
                        onClick={() => handleDelete(event)}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>

                    )}

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {/* FOOTER */}

        <div className="mt-10 flex items-center gap-2 border-t border-purple-500/10 pt-5 text-sm text-slate-500">

          <ShieldCheck
            size={18}
            className="text-purple-400"
          />

          TechWiz Event Management • Authorized Access Only

        </div>

      </div>

    </div>
  );
}