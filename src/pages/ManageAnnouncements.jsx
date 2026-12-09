import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

import {
  ArrowLeft,
  Megaphone,
  Search,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Globe,
  RefreshCw,
  BellRing,
  X,
  Send,
  ShieldCheck,
} from "lucide-react";

const emptyForm = {
  title: "",
  message: "",
  category: "general",
  is_published: true,
};

const categories = [
  "general",
  "event",
  "workshop",
  "important",
];

const categoryColors = {
  general: "bg-blue-500/10 text-blue-300",
  event: "bg-purple-500/10 text-purple-300",
  workshop: "bg-cyan-500/10 text-cyan-300",
  important: "bg-amber-500/10 text-amber-300",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#090b17] px-4 py-3 text-white outline-none focus:border-purple-500 placeholder:text-gray-500";

const panelClass =
  "rounded-2xl border border-purple-500/20 bg-[#101322] p-6";

const primaryButton =
  "flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-50";

function ManageAnnouncements() {
  const navigate = useNavigate();

  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [role, setRole] = useState(null);
  const [allowed, setAllowed] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setLoading(true);
    setError("");
    setAllowed(false);
    setRole(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in to manage announcements.");
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, membership_status")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      setRole(profile.role);

      const hasAccess =
        profile.role === "admin" ||
        (
          profile.role === "lead" &&
          profile.membership_status === "approved"
        );

      if (!hasAccess) {
        setError(
          "Only administrators and approved leads can manage announcements."
        );
        return;
      }

      setAllowed(true);
      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnnouncements = async () => {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setAnnouncements(data || []);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!allowed || saving) return;

    setError("");
    setSuccess("");

    if (!form.title.trim() || !form.message.trim()) {
      setError("Please enter a title and message.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const announcementData = {
        title: form.title.trim(),
        message: form.message.trim(),
        category: form.category,
        is_published: form.is_published,
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("announcements")
          .update(announcementData)
          .eq("id", editingId)
          .select("id")
          .single();
      } else {
        result = await supabase
          .from("announcements")
          .insert({
            ...announcementData,
            created_by: user.id,
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      setSuccess(
        editingId
          ? "Announcement updated successfully!"
          : form.is_published
            ? "Announcement published successfully!"
            : "Draft saved successfully!"
      );

      resetForm();
      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setForm({
      title: item.title || "",
      message: item.message || "",
      category: item.category || "general",
      is_published: item.is_published === true,
    });

    setError("");
    setSuccess("");

    document
      .getElementById("announcement-form")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  };

  const handleDelete = async (item) => {
    if (role !== "admin" || !allowed || saving) {
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete "${item.title}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", item.id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === item.id) {
        resetForm();
      }

      setSuccess("Announcement deleted successfully!");
      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const togglePublication = async (item) => {
    if (!allowed || saving) return;

    setError("");
    setSuccess("");
    setSaving(true);

    const nextStatus = item.is_published !== true;

    try {
      const { error } = await supabase
        .from("announcements")
        .update({
          is_published: nextStatus,
        })
        .eq("id", item.id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === item.id) {
        setForm((previous) => ({
          ...previous,
          is_published: nextStatus,
        }));
      }

      setSuccess(
        nextStatus
          ? "Announcement published successfully!"
          : "Announcement moved to drafts."
      );

      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const publishedCount = announcements.filter(
    (item) => item.is_published === true
  ).length;

  const draftCount =
    announcements.length - publishedCount;

  const importantCount = announcements.filter(
    (item) => item.category === "important"
  ).length;

  const filteredAnnouncements = announcements.filter((item) => {
    const query = search.toLowerCase().trim();

    const matchesSearch =
      (item.title || "").toLowerCase().includes(query) ||
      (item.message || "").toLowerCase().includes(query);

    const matchesCategory =
      categoryFilter === "all" ||
      item.category === categoryFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (
        statusFilter === "published" &&
        item.is_published === true
      ) ||
      (
        statusFilter === "draft" &&
        item.is_published !== true
      );

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = [
    {
      label: "Total Announcements",
      value: announcements.length,
      icon: Megaphone,
      color: "text-purple-300",
      background: "bg-purple-500/15",
      border: "border-purple-500/25",
    },
    {
      label: "Published",
      value: publishedCount,
      icon: Globe,
      color: "text-emerald-300",
      background: "bg-emerald-500/15",
      border: "border-emerald-500/25",
    },
    {
      label: "Drafts",
      value: draftCount,
      icon: FileText,
      color: "text-blue-300",
      background: "bg-blue-500/15",
      border: "border-blue-500/25",
    },
    {
      label: "Important",
      value: importantCount,
      icon: BellRing,
      color: "text-amber-300",
      background: "bg-amber-500/15",
      border: "border-amber-500/25",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070914] flex items-center justify-center text-white">
        <RefreshCw className="mr-3 animate-spin text-purple-400" />
        Loading announcements...
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#070914] flex items-center justify-center p-6 text-white">
        <div className={`${panelClass} max-w-lg text-center`}>
          <ShieldCheck
            size={48}
            className="mx-auto mb-5 text-purple-400"
          />

          <h1 className="text-3xl font-bold">
            Access Restricted
          </h1>

          <p className="my-5 text-gray-400">
            {error || "You do not have permission to access this page."}
          </p>

          <button
            className={`${primaryButton} mx-auto`}
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070914] text-white">
      <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-10">

        {/* HEADER */}

        <button
          onClick={() =>
            navigate(role === "admin" ? "/admin" : "/dashboard")
          }
          className="mb-7 flex items-center gap-2 text-gray-400 transition hover:text-purple-300"
        >
          <ArrowLeft size={19} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <Megaphone
                size={34}
                className="text-purple-400"
              />

              <h1 className="text-3xl font-bold md:text-5xl">
                Manage{" "}
                <span className="bg-gradient-to-r from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">
                  Announcements
                </span>
              </h1>
            </div>

            <p className="text-gray-400">
              Create, publish and manage TechWiz club updates.
            </p>
          </div>

          <button
            disabled={saving}
            onClick={checkAccess}
            className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3 text-purple-300 hover:bg-purple-500/20 disabled:opacity-50"
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className={`rounded-2xl border ${stat.border} bg-gradient-to-br from-[#171528] to-[#101322] p-5`}
              >
                <div className="flex items-center gap-4">
                  <div className={`rounded-xl p-4 ${stat.background}`}>
                    <Icon
                      size={27}
                      className={stat.color}
                    />
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">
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

        {/* NOTIFICATIONS */}

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
          >
            <AlertCircle size={21} />
            <span>{error}</span>

            <button
              aria-label="Dismiss error"
              onClick={() => setError("")}
              className="ml-auto"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300"
          >
            <CheckCircle2 size={21} />
            <span>{success}</span>

            <button
              aria-label="Dismiss notification"
              onClick={() => setSuccess("")}
              className="ml-auto"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* CREATE / EDIT FORM */}

        <div
          id="announcement-form"
          className={`${panelClass} mb-8 scroll-mt-6`}
        >
          <div className="mb-6 flex items-center gap-3">
            {editingId ? (
              <Pencil className="text-purple-400" />
            ) : (
              <Plus className="text-purple-400" />
            )}

            <h2 className="text-2xl font-bold">
              {editingId
                ? "Edit Announcement"
                : "Create Announcement"}
            </h2>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm text-gray-300">
                  Announcement Title
                </span>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="Enter announcement title"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm text-gray-300">
                  Category
                </span>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option
                      key={category}
                      value={category}
                    >
                      {category.charAt(0).toUpperCase() +
                        category.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm text-gray-300">
                Announcement Message
              </span>

              <textarea
                name="message"
                value={form.message}
                onChange={handleChange}
                required
                rows={6}
                placeholder="Write your announcement here..."
                className={`${inputClass} resize-y`}
              />
            </label>

            <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="is_published"
                  checked={form.is_published}
                  onChange={handleChange}
                  className="h-5 w-5 accent-purple-500"
                />

                <div>
                  <p className="font-semibold">
                    Publish announcement
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Uncheck this option to save as a private draft.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className={primaryButton}
              >
                {saving ? (
                  <RefreshCw
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={18} />
                )}

                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Announcement"
                    : form.is_published
                      ? "Publish Announcement"
                      : "Save Draft"}
              </button>

              {editingId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    resetForm();
                    setError("");
                    setSuccess("");
                  }}
                  className="rounded-xl border border-white/10 px-5 py-3 text-gray-300 hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>

        {/* ANNOUNCEMENT LIST */}

        <div className={panelClass}>
          <div className="mb-6 flex items-center gap-3">
            <Megaphone className="text-purple-400" />

            <h2 className="text-2xl font-bold">
              Existing Announcements
            </h2>
          </div>

          {/* SEARCH AND FILTERS */}

          <div className="mb-6 grid gap-4 lg:grid-cols-[2fr_1fr_1fr]">
            <div className="relative">
              <Search
                size={20}
                className="absolute left-4 top-3.5 text-gray-500"
              />

              <input
                aria-label="Search announcements"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search announcements..."
                className={`${inputClass} pl-12`}
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value)
              }
              className={inputClass}
            >
              <option value="all">All Categories</option>

              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category.charAt(0).toUpperCase() +
                    category.slice(1)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by publication status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value)
              }
              className={inputClass}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {/* ANNOUNCEMENT CARDS */}

          {filteredAnnouncements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-14 text-center">
              <Megaphone
                size={40}
                className="mx-auto mb-4 text-gray-600"
              />

              <p className="text-gray-400">
                No announcements found.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 xl:grid-cols-2">
              {filteredAnnouncements.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-purple-500/15 bg-[#090c18] p-5 transition hover:border-purple-500/40"
                >
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        categoryColors[item.category] ||
                        categoryColors.general
                      }`}
                    >
                      {item.category || "general"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        item.is_published
                          ? "bg-emerald-500/10 text-emerald-300"
                          : "bg-gray-500/15 text-gray-300"
                      }`}
                    >
                      {item.is_published
                        ? "Published"
                        : "Draft"}
                    </span>
                  </div>

                  <h3 className="mb-3 break-words text-xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mb-5 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-400">
                    {item.message}
                  </p>

                  <p className="mb-5 text-xs text-gray-500">
                    Created:{" "}
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString()
                      : "Not available"}
                  </p>

                  <div className="flex flex-wrap gap-2 border-t border-white/5 pt-4">
                    <button
                      disabled={saving}
                      onClick={() => handleEdit(item)}
                      className="flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/20 disabled:opacity-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      disabled={saving}
                      onClick={() =>
                        togglePublication(item)
                      }
                      className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
                    >
                      <Globe size={15} />

                      {item.is_published
                        ? "Unpublish"
                        : "Publish"}
                    </button>

                    {role === "admin" && (
                      <button
                        disabled={saving}
                        onClick={() => handleDelete(item)}
                        className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-6 text-sm text-gray-500">
            Showing {filteredAnnouncements.length} of{" "}
            {announcements.length} announcements.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ManageAnnouncements;