import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./LeadDashboard.css";
import {
  AlertCircle,
  BarChart3,
  Camera,
  ClipboardList,
  Crown,
  Layers,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

const emptyTask = {
  title: "",
  description: "",
  domain_id: "",
  assigned_to: "",
  due_date: "",
  points: 10,
  priority: "medium",
};

const statusLabel = {
  pending: "Pending",
  submitted: "Awaiting approval",
  approved: "Approved",
  rejected: "Needs revision",
};

function normalizeDomains(value) {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [value];
    } catch {
      return value ? [value] : [];
    }
  }

  return [];
}

function memberBelongsToDomain(member, domain) {
  if (!member || !domain) return false;

  return normalizeDomains(member.domains).some((value) => {
    if (value && typeof value === "object") {
      value = value.name ?? value.id ?? "";
    }

    const normalized = String(value).trim().toLowerCase();

    return (
      normalized === String(domain.name).trim().toLowerCase() ||
      normalized === String(domain.id).trim().toLowerCase()
    );
  });
}

export default function LeadDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [domains, setDomains] = useState([]);
  const [members, setMembers] = useState([]);
  const [teamLeads, setTeamLeads] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [points, setPoints] = useState([]);

  const [tab, setTab] = useState("overview");
  const [form, setForm] = useState(emptyTask);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!auth?.user) {
        navigate("/login", { replace: true });
        return;
      }

      setUser(auth.user);

      const { data: me, error: meError } = await supabase
        .from("profiles")
        .select(
          "id,full_name,email,role,membership_status,avatar_url"
        )
        .eq("id", auth.user.id)
        .single();

      if (meError) throw meError;

      if (!["admin", "lead"].includes(me.role)) {
        throw new Error(
          "This dashboard is available only to administrators and domain leads."
        );
      }

      setProfile(me);

      const [
        domainResult,
        memberResult,
        taskResult,
        pointResult,
      ] = await Promise.all([
        supabase
          .from("domains")
          .select("id,name,description,lead_id,is_active")
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("profiles")
          .select(
            "id,full_name,email,role,membership_status,domains,avatar_url"
          )
          .eq("membership_status", "approved")
          .order("full_name"),

        supabase
          .from("club_tasks")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("club_points")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      for (const result of [
        domainResult,
        memberResult,
        taskResult,
        pointResult,
      ]) {
        if (result.error) throw result.error;
      }

      let visibleDomains = domainResult.data || [];

      if (me.role === "lead") {
        visibleDomains = visibleDomains.filter(
          (domain) => domain.lead_id === me.id
        );
      }

      const visibleDomainIds = visibleDomains.map(
        (domain) => domain.id
      );

      let visibleMembers = (memberResult.data || []).filter(
        (member) =>
          member.role === "member" &&
          member.membership_status === "approved"
      );

      if (me.role === "lead") {
        visibleMembers = visibleMembers.filter((member) =>
          visibleDomains.some((domain) =>
            memberBelongsToDomain(member, domain)
          )
        );
      }

      const visibleLeads = (memberResult.data || []).filter(
        (person) =>
          person.role === "lead" &&
          visibleDomains.some(
            (domain) => domain.lead_id === person.id
          )
      );

      setDomains(visibleDomains);
      setMembers(visibleMembers);
      setTeamLeads(visibleLeads);

      setTasks(
        (taskResult.data || []).filter(
          (task) =>
            me.role === "admin" ||
            visibleDomainIds.includes(task.domain_id)
        )
      );

      setPoints(
        (pointResult.data || []).filter(
          (point) =>
            me.role === "admin" ||
            visibleDomainIds.includes(point.domain_id)
        )
      );

      setForm((current) => ({
        ...current,
        domain_id: visibleDomainIds.includes(current.domain_id)
          ? current.domain_id
          : visibleDomains[0]?.id || "",
        assigned_to: "",
      }));
    } catch (e) {
      console.error("Dashboard loading error:", e);
      setError(e.message || "Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const domainIds = useMemo(
    () => new Set(domains.map((domain) => domain.id)),
    [domains]
  );

  const visibleTasks = tasks.filter((task) =>
    domainIds.has(task.domain_id)
  );

  const totalPoints = points.reduce(
    (total, point) => total + Number(point.points || 0),
    0
  );

  const filteredTasks = visibleTasks.filter((task) => {
    const matchesSearch =
      `${task.title} ${task.description || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || task.status === statusFilter;

    const matchesPriority =
      priorityFilter === "all" ||
      (task.priority || "medium") === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const workloadByMember = useMemo(() => {
    const counts = {};

    visibleTasks.forEach((task) => {
      if (task.status !== "approved") {
        counts[task.assigned_to] =
          (counts[task.assigned_to] || 0) + 1;
      }
    });

    return counts;
  }, [visibleTasks]);

  const assignableMembers = useMemo(() => {
    const selectedDomain = domains.find(
      (domain) => domain.id === form.domain_id
    );

    if (!selectedDomain) return [];

    return members.filter((member) =>
      memberBelongsToDomain(member, selectedDomain)
    );
  }, [members, domains, form.domain_id]);

  const memberName = (id) => {
    const member = members.find((item) => item.id === id);
    return member?.full_name || member?.email || "Member";
  };

  const domainName = (id) =>
    domains.find((domain) => domain.id === id)?.name || "Domain";

  const leaderboard = useMemo(() => {
    return members
      .map((member) => ({
        ...member,
        score: points
          .filter((point) => point.user_id === member.id)
          .reduce(
            (total, point) => total + Number(point.points || 0),
            0
          ),
      }))
      .sort((a, b) => b.score - a.score);
  }, [members, points]);

  // Profile photo upload
  async function uploadProfilePhoto(event) {
    const file = event.target.files?.[0];

    if (!file || !user?.id) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Image size must be 1 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    setError("");
    setNotice("");

    let uploadedPath = null;

    try {
      const extension =
        file.type === "image/jpeg"
          ? "jpg"
          : file.type.split("/")[1];

      const filePath = `${user.id}/${Date.now()}.${extension}`;

      const { error: storageError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: false,
          contentType: file.type,
        });

      if (storageError) {
        throw new Error(
          `STORAGE UPLOAD ERROR: ${storageError.message}`
        );
      }

      uploadedPath = filePath;

      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = publicData?.publicUrl;

      if (!avatarUrl) {
        throw new Error("Could not generate the profile photo URL.");
      }

      const {
        data: updatedProfile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", user.id)
        .select("id, avatar_url")
        .single();

      if (profileError) {
        throw new Error(
          `PROFILE UPDATE ERROR: ${profileError.message}`
        );
      }

      setProfile((previous) => ({
        ...previous,
        avatar_url: updatedProfile.avatar_url,
      }));

      uploadedPath = null;
      setNotice("Profile photo updated successfully.");

      await load();
    } catch (e) {
      console.error("PROFILE PHOTO UPLOAD FAILED:", e);

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("avatars")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error(
            "Profile photo cleanup failed:",
            cleanupError
          );
        }
      }

      setError(e.message || "Unable to update profile photo.");
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  }

  // Assign a new task
  async function createTask(e) {
    e.preventDefault();

    if (saving) return;

    setError("");
    setNotice("");

    if (!form.title.trim()) {
      setError("Enter a task title.");
      return;
    }

    if (!form.domain_id || !form.assigned_to) {
      setError("Choose a domain and an approved member.");
      return;
    }

    const selectedDomain = domains.find(
      (domain) => domain.id === form.domain_id
    );

    const selectedMember = assignableMembers.find(
      (member) => member.id === form.assigned_to
    );

    if (!selectedDomain || !selectedMember) {
      setError("The selected member does not belong to this domain.");
      return;
    }

    setSaving(true);

    try {
      const { data: inserted, error: insertError } =
        await supabase
          .from("club_tasks")
          .insert({
            title: form.title.trim(),
            description: form.description.trim() || null,
            domain_id: form.domain_id,
            assigned_to: form.assigned_to,
            assigned_by: user.id,
            due_date: form.due_date || null,
            points: Number(form.points),
            priority: form.priority,
            status: "pending",
          })
          .select("*")
          .single();

      if (insertError) throw insertError;

      setTasks((previous) => [inserted, ...previous]);

      setForm({
        ...emptyTask,
        domain_id: domains[0]?.id || "",
      });

      setShowForm(false);
      setNotice("Task assigned successfully.");
    } catch (e) {
      setError(e.message || "Unable to assign task.");
    } finally {
      setSaving(false);
    }
  }

  
  // Database RPC handles domain authorization and atomic points awarding.
  
async function updateStatus(task, status, reviewComment = "") {
  setError("");
  setNotice("Processing your approval...");

  if (
    profile?.role !== "lead" ||
    !domainIds.has(task.domain_id) ||
    task.status !== "submitted" ||
    !["approved", "rejected"].includes(status)
  ) {
    setNotice("");
    setError(
      "You are not allowed to review this task. Check your lead role and domain assignment."
    );
    return;
  }

  try {console.log("TASK REVIEW DEBUG:", {
  taskId: task.id,
  status,
  reviewComment,
});
   const { data, error: reviewError } = await supabase.rpc(
  "review_club_task",
  {
    p_task_id: task.id,
    p_status: status,
    p_review_comment: reviewComment?.trim() || null,
  }
);

console.log("REVIEW RPC RESPONSE:", data);
console.log("REVIEW RPC ERROR:", reviewError);

if (reviewError) throw reviewError;

if (!data) {
  throw new Error("The review did not return an updated task.");
}

    await load();

    setNotice(
      status === "approved"
        ? "Task approved and points awarded successfully!"
        : "Task returned for revision."
    );

    setError("");
  } catch (e) {
    console.error("TASK APPROVAL ERROR:", e);
    await load();
    setNotice("");
    setError(e.message || "Approval failed. Check Supabase permissions.");
  }
}


  // Member task submission
  async function submitTask(task) {
    setError("");
    setNotice("");

    if (
      task.assigned_to !== user?.id ||
      !["pending", "rejected"].includes(task.status)
    ) {
      setError("This task cannot be submitted in its current state.");
      return;
    }

    try {
      const { data, error: submitError } = await supabase
        .from("club_tasks")
        .update({
          status: "submitted",
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", task.id)
        .eq("assigned_to", user.id)
        .in("status", ["pending", "rejected"])
        .select("*")
        .single();

      if (submitError) throw submitError;

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? data : item
        )
      );

      setNotice("Task submitted for approval.");
    } catch (e) {
      setError(e.message || "Unable to submit task.");
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  const nav = [
    ["overview", "Overview", BarChart3],
    ["tasks", "Tasks & Assignment", ClipboardList],
    ["approvals", "Task Approvals", ClipboardList],
    ["points", "Points & Leaderboard", Trophy],
    ["members", "Members & Leads", Users],
    ["performance", "Domain Performance", Layers],
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080E1D] p-8 text-white">
        <RefreshCw className="mr-2 inline animate-spin" />
        Loading TechWiz workspace...
      </div>
    );
  }

  if (!profile || !["admin", "lead"].includes(profile.role)) {
    return (
      <main className="min-h-screen bg-[#080E1D] p-8 text-white">
        <p className="text-red-300">
          {error || "Access restricted."}
        </p>
        <Link className="text-cyan-300" to="/">
          Return to website
        </Link>
      </main>
    );
  }

  return (
    <div className="lead-dashboard-theme min-h-screen lg:flex">      <style>{`
        .lead-dashboard-theme {
          min-height: 100vh;
          background: #080E1D;
          color: #F8FAFC;
        }

        .lead-dashboard-theme .lead-panel {
          background: #0D1728;
          border: 1px solid rgba(148,163,184,.15);
          border-radius: 18px;
        }

        .lead-dashboard-theme .lead-subpanel {
          background: #14253A;
          border: 1px solid #344B65;
          border-radius: 14px;
        }

        .lead-dashboard-theme input,
        .lead-dashboard-theme select,
        .lead-dashboard-theme textarea {
          display: block;
          width: 100%;
          min-height: 46px;
          padding: 12px 14px;
          background: #172A40 !important;
          color: #F8FAFC !important;
          border: 1px solid #344B65 !important;
          border-radius: 11px !important;
          font-family: inherit;
          font-size: 14px;
          font-weight: 500;
          outline: none;
          box-shadow: none;
          transition:
            background-color .2s ease,
            border-color .2s ease,
            box-shadow .2s ease;
        }

        .lead-dashboard-theme textarea {
          min-height: 110px;
          resize: vertical;
          line-height: 1.6;
        }

        .lead-dashboard-theme input::placeholder,
        .lead-dashboard-theme textarea::placeholder {
          color: #91A4BA !important;
          opacity: 1;
        }

        .lead-dashboard-theme input:hover,
        .lead-dashboard-theme select:hover,
        .lead-dashboard-theme textarea:hover {
          background: #1B324B !important;
          border-color: #4B6B8B !important;
        }

        .lead-dashboard-theme input:focus,
        .lead-dashboard-theme select:focus,
        .lead-dashboard-theme textarea:focus {
          background: #1B324B !important;
          border-color: #22D3EE !important;
          outline: none;
          box-shadow: 0 0 0 3px rgba(34,211,238,.13) !important;
        }

        .lead-dashboard-theme select {
          cursor: pointer;
          color-scheme: dark;
        }

        .lead-dashboard-theme input[type="date"] {
          color-scheme: dark;
        }

        .lead-dashboard-theme input[type="number"] {
          font-variant-numeric: tabular-nums;
        }

        /* IMPORTANT: prevent the file input from becoming visible */
        .lead-dashboard-theme input[type="file"] {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
          min-height: 0 !important;
          padding: 0 !important;
          border: 0 !important;
        }

        .lead-dashboard-theme button {
          transition: all .2s ease;
        }

        .lead-dashboard-theme button:disabled {
          cursor: not-allowed;
          opacity: .55;
        }

        .lead-dashboard-theme .priority-badge {
          display: inline-flex;
          align-items: center;
          padding: 5px 11px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .lead-dashboard-theme .priority-high {
          color: #FDA4AF;
          background: rgba(244,63,94,.13);
        }

        .lead-dashboard-theme .priority-medium {
          color: #FCD34D;
          background: rgba(245,158,11,.13);
        }

        .lead-dashboard-theme .priority-low {
          color: #6EE7B7;
          background: rgba(16,185,129,.13);
        }

        .lead-dashboard-theme .task-overdue {
          border-color: rgba(248,113,113,.6) !important;
          box-shadow: 0 0 0 1px rgba(248,113,113,.12);
        }

        .lead-dashboard-theme .overdue-label {
          color: #FCA5A5;
          font-size: 11px;
          font-weight: 800;
        }

        .lead-dashboard-theme ::-webkit-scrollbar {
          width: 7px;
          height: 7px;
        }

        .lead-dashboard-theme ::-webkit-scrollbar-track {
          background: #0D1728;
        }

        .lead-dashboard-theme ::-webkit-scrollbar-thumb {
          background: #344B65;
          border-radius: 10px;
        }

        .lead-dashboard-theme ::-webkit-scrollbar-thumb:hover {
          background: #4B6B8B;
        }

        @media (max-width: 1023px) {
          .lead-dashboard-theme aside {
            border-right: none;
            border-bottom: 1px solid rgba(148,163,184,.15);
          }
        }

        @media (max-width: 640px) {
          .lead-dashboard-theme input,
          .lead-dashboard-theme select,
          .lead-dashboard-theme textarea {
            font-size: 16px;
          }
        }
      `}</style>

      {/* FIXED SIDEBAR */}
      <aside className="w-full shrink-0 bg-[#0D1728] text-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-screen lg:w-[298px] lg:flex-col lg:overflow-y-auto">

        {/* BRAND */}
        <div className="flex items-center gap-4 border-b border-white/10 px-6 py-6">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border border-purple-400/50 bg-[#120d24] shadow-[0_0_24px_rgba(168,85,247,0.28)]">
            <img
              src="/techwiz-logo.webp"
              alt="TechWiz Club logo"
              className="h-full w-full rounded-full object-cover"
            />
          </div>

          <div>
            <b className="text-xl font-black tracking-tight">
              TECHWIZ
            </b>
            <p className="text-sm text-slate-400">
              Lead workspace
            </p>
          </div>
        </div>

        {/* SIDEBAR LABEL */}
        <div className="px-7 pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            Workspace
          </p>
        </div>

        {/* NAVIGATION */}
        <nav className="flex gap-2 overflow-x-auto p-4 lg:flex-1 lg:flex-col lg:overflow-visible">
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => {
                setTab(id);
                setError("");
                setNotice("");
              }}
              className={`flex shrink-0 items-center gap-4 rounded-xl px-4 py-4 text-left text-sm font-semibold transition lg:w-full ${
                tab === id
                  ? "border border-cyan-400/15 bg-cyan-400/10 text-cyan-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={20} />
              <span>{label}</span>
              {tab === id && <span className="ml-auto">›</span>}
            </button>
          ))}
        </nav>

        {/* SIDEBAR MESSAGE */}
        <div className="mx-4 mb-5 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.05] p-5">
          <Sparkles size={23} className="text-cyan-300" />

          <b className="mt-3 block text-cyan-300">
            Build · Collaborate · Innovate
          </b>

          <p className="mt-2 text-xs leading-6 text-slate-400">
            TechWiz Club workspace
          </p>
        </div>

        {/* SIGN OUT */}
        <div className="mt-auto shrink-0 border-t border-white/10 p-5">
          <button
            onClick={signOut}
            className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-300"
          >
            <LogOut size={20} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1 lg:ml-[298px]">

        {/* TOP HEADER */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#080E1D]/95 px-5 py-5 backdrop-blur-xl md:px-9">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">
              Lead Management & Performance Hub
            </p>

            <h1 className="mt-1 text-2xl font-black">
              {nav.find((item) => item[0] === tab)?.[1]}
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Manage your domains, members and tasks
            </p>
          </div>

          <div className="flex items-center gap-3">

            {/* REFRESH */}
            <button
              onClick={load}
              disabled={loading}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300 disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            {/* PROFILE */}
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2 sm:px-3">
              <Avatar person={profile} size="h-9 w-9" />

              <div className="hidden sm:block">
                <b className="block max-w-36 truncate text-sm">
                  {profile.full_name || profile.email}
                </b>

                <span className="text-xs text-slate-400">
                  {profile.role === "admin"
                    ? "Administrator"
                    : "Domain Lead"}
                </span>
              </div>
            </div>

            {/* COMPACT CAMERA BUTTON */}
            <label
              title="Change profile photo"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#172A40] p-0 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-300"
            >
              <Camera size={15} strokeWidth={2} />

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={uploadProfilePhoto}
                disabled={uploadingPhoto}
              />
            </label>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="mx-auto max-w-[1600px] space-y-6 p-5 md:p-8">

          {/* ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300"
            >
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {notice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300"
            >
              {uploadingPhoto ? "Uploading photo..." : notice}
            </div>
          )}

          {/* OVERVIEW STATISTICS */}
          {tab === "overview" && (
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                icon={Users}
                label="Approved members"
                value={members.length}
              />

              <Stat
                icon={Layers}
                label="Your domains"
                value={domains.length}
              />

              <Stat
                icon={ClipboardList}
                label="Open tasks"
                value={
                  visibleTasks.filter(
                    (task) => task.status !== "approved"
                  ).length
                }
              />

              <Stat
                icon={Trophy}
                label="Points awarded"
                value={totalPoints}
              />
            </section>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <>
              <section className="lead-panel p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">
                      Your domains
                    </h2>

                    <p className="text-sm text-slate-400">
                      Loaded from the TechWiz database
                    </p>
                  </div>

                  <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-sm text-cyan-300">
                    {domains.length} active
                  </span>
                </div>

                {domains.length ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {domains.map((domain) => {
                      const domainTasks = visibleTasks.filter(
                        (task) => task.domain_id === domain.id
                      );

                      const approved = domainTasks.filter(
                        (task) => task.status === "approved"
                      ).length;

                      return (
                        <div
                          key={domain.id}
                          className="lead-subpanel p-5"
                        >
                          <div className="flex items-center gap-2 text-cyan-300">
                            <Layers size={18} />
                            <b>{domain.name}</b>
                          </div>

                          <p className="mt-2 min-h-10 text-sm text-slate-400">
                            {domain.description ||
                              "No description available."}
                          </p>

                          <div className="mt-4 flex justify-between text-sm">
                            <span>{domainTasks.length} tasks</span>
                            <span className="font-semibold text-emerald-300">
                              {approved} approved
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <Empty text="No active domains are assigned to this account." />
                )}
              </section>

              <section className="lead-panel p-6">
                <h2 className="mb-4 text-xl font-bold">
                  Recent tasks
                </h2>

                <TaskTable
                  tasks={visibleTasks.slice(0, 6)}
                  memberName={memberName}
                  domainName={domainName}
                />
              </section>
            </>
          )}          {/* TASK MANAGEMENT */}
          {tab === "tasks" && (
            <section className="lead-panel p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Task management
                  </h2>

                  <p className="text-sm text-slate-400">
                    Assign work to members in your domains.
                  </p>
                </div>

                <button
                  onClick={() => setShowForm((value) => !value)}
                  className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-[#071321] transition hover:bg-cyan-400"
                >
                  <Plus size={18} />
                  Assign task
                </button>
              </div>

              {showForm && (
                <form
                  onSubmit={createTask}
                  className="lead-subpanel mb-6 grid gap-4 p-5 md:grid-cols-2"
                >
                  <Field label="Task title">
                    <input
                      required
                      value={form.title ?? ""} onChange={(e) =>
                        setForm({
                          ...form,
                          title: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                      placeholder="Enter task title"
                    />
                  </Field>

                  <Field label="Domain">
                    <select
                      required
                      value={form.domain_id}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          domain_id: e.target.value,
                          assigned_to: "",
                        })
                      }
                      className="control w-full p-3"
                    >
                      <option value="">Select domain</option>

                      {domains.map((domain) => (
                        <option
                          key={domain.id}
                          value={domain.id}
                        >
                          {domain.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Assign to">
                    <select
                      required
                      value={form.assigned_to}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          assigned_to: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                      disabled={!form.domain_id}
                    >
                      <option value="">
                        Select approved member
                      </option>

                      {assignableMembers.map((member) => (
                        <option
                          key={member.id}
                          value={member.id}
                        >
                          {member.full_name || member.email}
                        </option>
                      ))}
                    </select>

                    {form.domain_id &&
                      assignableMembers.length === 0 && (
                        <p className="mt-2 text-sm text-amber-400">
                          No approved members are registered under this domain.
                        </p>
                      )}
                  </Field>

                  <Field label="Deadline">
                    <input
                      type="date"
                      value={form.due_date}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          due_date: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                    />
                  </Field>

                  <Field label="Task priority">
                    <select
                      value={form.priority}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          priority: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </Field>

                  <Field label="Points on approval">
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      required
                      value={form.points}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          points: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                    />
                  </Field>

                  <Field label="Description">
                    <textarea
                      value={form.description}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          description: e.target.value,
                        })
                      }
                      className="control w-full p-3"
                      rows="2"
                    />
                  </Field>

                  <div className="flex gap-2 md:col-span-2">
                    <button
                      disabled={
                        saving ||
                        !assignableMembers.some(
                          (member) =>
                            member.id === form.assigned_to
                        )
                      }
                      className="rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-[#071321] disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save task"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-xl border border-white/10 px-5 py-3"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* SEARCH */}
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#080E1D] px-3">
                <Search size={18} className="text-slate-400" />

                <input
                  className="w-full border-0 py-3 outline-none"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {/* STATUS AND PRIORITY FILTERS */}
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <select
                  className="control p-3"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value)
                  }
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="submitted">Awaiting approval</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Needs revision</option>
                </select>

                <select
                  className="control p-3"
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value)
                  }
                >
                  <option value="all">All priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </div>

              <TaskTable
                tasks={filteredTasks}
                memberName={memberName}
                domainName={domainName}
              />
            </section>
          )}

          {/* TASK APPROVALS */}
          {tab === "approvals" && (
            <section className="lead-panel p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Your domain task approvals
                  </h2>

                  <p className="text-sm text-slate-400">
                    Review submissions from members in your assigned domains.
                  </p>
                </div>

                <span className="rounded-full bg-amber-500/15 px-3 py-2 text-sm font-semibold text-amber-300">
                  {
                    visibleTasks.filter(
                      (task) => task.status === "submitted"
                    ).length
                  }{" "}
                  awaiting review
                </span>
              </div>

              {profile.role === "lead" ? (
                <TaskTable
                  tasks={visibleTasks.filter(
                    (task) => task.status === "submitted"
                  )}
                  memberName={memberName}
                  domainName={domainName}
                  canReview
                  onApprove={updateStatus}
                />
              ) : (
                <Empty text="Task approvals are handled by the relevant domain leads." />
              )}
            </section>
          )}

          {/* POINTS AND LEADERBOARD */}
          {tab === "points" && (
            <section className="lead-panel p-6">
              <h2 className="mb-8 text-xl font-bold">
                Points history & leaderboard
              </h2>

              {leaderboard.length > 0 ? (
                <>
                  <div className="mb-10 grid grid-cols-3 items-end gap-3 sm:gap-8">

                    {/* SECOND PLACE */}
                    {leaderboard[1] ? (
                      <div className="flex flex-col items-center text-center">
                        <span className="mb-3 text-2xl">🥈</span>

                        <div className="rounded-full border-4 border-slate-400 p-1 shadow-md">
                          <Avatar
                            person={leaderboard[1]}
                            size="h-16 w-16 sm:h-24 sm:w-24"
                          />
                        </div>

                        <h3 className="mt-3 max-w-full truncate font-bold">
                          {leaderboard[1].full_name ||
                            leaderboard[1].email}
                        </h3>

                        <p className="text-sm text-slate-400">
                          {leaderboard[1].score} pts
                        </p>

                        <div className="mt-3 w-full rounded-t-2xl bg-slate-700 py-5">
                          <b className="text-2xl text-slate-200">2</b>
                          <p className="text-xs font-semibold text-slate-300">
                            SECOND
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    {/* FIRST PLACE */}
                    <div className="flex flex-col items-center text-center">
                      <span className="mb-3 text-3xl">👑</span>

                      <div className="rounded-full border-4 border-amber-400 p-1 shadow-lg">
                        <Avatar
                          person={leaderboard[0]}
                          size="h-20 w-20 sm:h-28 sm:w-28"
                        />
                      </div>

                      <h3 className="mt-3 max-w-full truncate font-bold">
                        {leaderboard[0].full_name ||
                          leaderboard[0].email}
                      </h3>

                      <p className="font-bold text-amber-300">
                        {leaderboard[0].score} pts
                      </p>

                      <div className="mt-3 w-full rounded-t-2xl bg-amber-500/15 py-8">
                        <b className="text-3xl text-amber-300">1</b>
                        <p className="text-xs font-bold text-amber-200">
                          CHAMPION
                        </p>
                      </div>
                    </div>

                    {/* THIRD PLACE */}
                    {leaderboard[2] ? (
                      <div className="flex flex-col items-center text-center">
                        <span className="mb-3 text-2xl">🥉</span>

                        <div className="rounded-full border-4 border-orange-400 p-1 shadow-md">
                          <Avatar
                            person={leaderboard[2]}
                            size="h-16 w-16 sm:h-24 sm:w-24"
                          />
                        </div>

                        <h3 className="mt-3 max-w-full truncate font-bold">
                          {leaderboard[2].full_name ||
                            leaderboard[2].email}
                        </h3>

                        <p className="text-sm text-slate-400">
                          {leaderboard[2].score} pts
                        </p>

                        <div className="mt-3 w-full rounded-t-2xl bg-orange-500/15 py-4">
                          <b className="text-2xl text-orange-300">3</b>
                          <p className="text-xs font-semibold text-orange-200">
                            THIRD
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>

                  {/* OTHER RANKINGS */}
                  {leaderboard.length > 3 && (
                    <div className="border-t border-white/10 pt-6">
                      <h3 className="mb-4 font-bold">
                        Other Rankings
                      </h3>

                      <div className="space-y-3">
                        {leaderboard.slice(3).map((member, index) => (
                          <div
                            key={member.id}
                            className="flex items-center gap-3 rounded-xl border border-white/10 p-3 transition hover:bg-white/5"
                          >
                            <span className="w-8 font-bold text-slate-400">
                              #{index + 4}
                            </span>

                            <Avatar
                              person={member}
                              size="h-12 w-12"
                            />

                            <div className="min-w-0 flex-1">
                              <b className="block truncate">
                                {member.full_name || member.email}
                              </b>

                              <p className="text-xs text-slate-400">
                                {normalizeDomains(member.domains).join(", ") ||
                                  "TechWiz Member"}
                              </p>
                            </div>

                            <b className="text-cyan-300">
                              {member.score} pts
                            </b>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Empty text="No leaderboard entries yet. Points appear after tasks are approved." />
              )}

              {/* AWARD HISTORY */}
              <h3 className="mb-3 mt-8 font-bold">
                Award history
              </h3>

              {points.map((point) => (
                <div
                  key={point.id}
                  className="flex justify-between gap-3 border-b border-white/10 py-3 text-sm"
                >
                  <span>
                    {point.reason || "Task points"} ·{" "}
                    {memberName(point.user_id)}
                  </span>

                  <b className="text-emerald-300">
                    +{point.points}
                  </b>
                </div>
              ))}
            </section>
          )}          {/* DOMAIN PERFORMANCE */}
          {tab === "performance" && (
            <section className="lead-panel p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold">
                  Domain-wise task performance
                </h2>

                <p className="text-sm text-slate-400">
                  Completion rate is approved tasks divided by total assigned tasks.
                </p>
              </div>

              {domains.length ? (
                <div className="space-y-6">
                  {domains.map((domain) => {
                    const domainTasks = visibleTasks.filter(
                      (task) => task.domain_id === domain.id
                    );

                    const approved = domainTasks.filter(
                      (task) => task.status === "approved"
                    ).length;

                    const submitted = domainTasks.filter(
                      (task) => task.status === "submitted"
                    ).length;

                    const pending = domainTasks.filter(
                      (task) => task.status === "pending"
                    ).length;

                    const rejected = domainTasks.filter(
                      (task) => task.status === "rejected"
                    ).length;

                    const completion = domainTasks.length
                      ? Math.round(
                          (approved / domainTasks.length) * 100
                        )
                      : 0;

                    const domainPoints = points
                      .filter(
                        (point) => point.domain_id === domain.id
                      )
                      .reduce(
                        (sum, point) =>
                          sum + Number(point.points || 0),
                        0
                      );

                    const lead = teamLeads.find(
                      (person) => person.id === domain.lead_id
                    );

                    return (
                      <div
                        key={domain.id}
                        className="lead-subpanel p-5"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar person={lead} />

                            <div>
                              <h3 className="font-bold">
                                {domain.name}
                              </h3>

                              <p className="text-xs text-slate-400">
                                {lead?.full_name || "Lead not assigned"}
                              </p>
                            </div>
                          </div>

                          <b className="text-lg text-cyan-300">
                            {completion}% complete
                          </b>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-700">
                          <div
                            className="h-full rounded-full bg-cyan-400 transition-all"
                            style={{ width: `${completion}%` }}
                          />
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                          <Metric
                            label="Total tasks"
                            value={domainTasks.length}
                          />

                          <Metric
                            label="Approved"
                            value={approved}
                          />

                          <Metric
                            label="Awaiting review"
                            value={submitted}
                          />

                          <Metric
                            label="Pending"
                            value={pending}
                          />

                          <Metric
                            label="Returned"
                            value={rejected}
                          />

                          <Metric
                            label="Points"
                            value={domainPoints}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Empty text="No domains are available for performance analysis." />
              )}
            </section>
          )}

          {/* MEMBERS AND LEADS */}
          {tab === "members" && (
            <section className="lead-panel p-6">
              <h2 className="mb-4 text-xl font-bold">
                Team leads and approved members
              </h2>

              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <Crown size={18} className="text-amber-300" />
                Domain team leads
              </h3>

              <div className="mb-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {teamLeads.map((lead) => {
                  const leadDomains = domains.filter(
                    (domain) => domain.lead_id === lead.id
                  );

                  const teamSize = members.filter((member) =>
                    leadDomains.some((domain) =>
                      memberBelongsToDomain(member, domain)
                    )
                  ).length;

                  return (
                    <div
                      key={lead.id}
                      className="lead-subpanel p-4"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          person={lead}
                          size="h-14 w-14"
                        />

                        <div className="min-w-0 flex-1">
                          <b className="block truncate">
                            {lead.full_name || lead.email}
                          </b>

                          <p className="text-xs text-slate-400">
                            {leadDomains
                              .map((domain) => domain.name)
                              .join(", ")}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {teamSize} team members
                          </p>
                        </div>

                        <Crown
                          size={18}
                          className="text-amber-400"
                        />
                      </div>
                    </div>
                  );
                })}

                {teamLeads.length === 0 && (
                  <Empty text="No domain leads are assigned to the visible domains." />
                )}
              </div>

              <h3 className="mb-3 font-bold">Members</h3>

              <div className="grid gap-3 md:grid-cols-2">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="lead-subpanel flex items-center gap-3 p-4"
                  >
                    <Avatar
                      person={member}
                      size="h-12 w-12"
                    />

                    <div className="min-w-0">
                      <b className="block truncate">
                        {member.full_name || "Unnamed member"}
                      </b>

                      <span className="text-xs text-slate-400">
                        {member.email} · Member
                      </span>

                      <p className="mt-1 text-xs text-cyan-300">
                        {workloadByMember[member.id] || 0} active tasks
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {members.length === 0 && (
                <Empty text="No approved domain members found. Check profiles.domains assignments." />
              )}
            </section>
          )}

        </div>
      </main>
    </div>
  );
}

// AVATAR COMPONENT
function Avatar({ person, size = "h-10 w-10" }) {
  const initials = (
    person?.full_name || person?.email || "U"
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  if (person?.avatar_url) {
    return (
      <img
        src={person.avatar_url}
        alt={person.full_name || "Profile photo"}
        className={`${size} shrink-0 rounded-full border border-slate-600 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${size} grid shrink-0 place-items-center rounded-full bg-slate-700 font-bold text-white`}
    >
      {initials}
    </div>
  );
}

// METRIC COMPONENT
function Metric({ label, value }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#101C30] p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <b className="mt-1 block text-lg">{value}</b>
    </div>
  );
}

// STAT COMPONENT
function Stat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0D1728] p-5">
      <span className="rounded-xl bg-cyan-500/10 p-3 text-cyan-300">
        <Icon size={24} />
      </span>

      <div>
        <p className="text-sm text-slate-400">{label}</p>
        <b className="text-2xl">{value}</b>
      </div>
    </div>
  );
}

// FORM FIELD COMPONENT
function Field({ label, children }) {
  return (
    <label className="block text-sm font-semibold text-slate-200">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

// EMPTY STATE COMPONENT
function Empty({ text }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-600 p-8 text-center text-sm text-slate-400">
      {text}
    </div>
  );
}

// TASK TABLE COMPONENT
function TaskTable({
  tasks,
  memberName,
  domainName,
  canReview = false,
  onApprove,
}) {
  const today = new Date().toISOString().slice(0, 10);

  return tasks.length ? (
    <div className="space-y-3">
      {tasks.map((task) => {
        const priority = ["low", "medium", "high"].includes(
          task.priority
        )
          ? task.priority
          : "medium";

        const overdue =
          task.due_date &&
          task.due_date < today &&
          task.status !== "approved";

        return (
          <div
            key={task.id}
            className={`flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#101C30] p-4 ${
              overdue ? "task-overdue" : ""
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <b>{task.title}</b>

                <span
                  className={`priority-badge priority-${priority}`}
                >
                  {priority}
                </span>

                {overdue && (
                  <span className="overdue-label">
                    OVERDUE
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-slate-400">
                {domainName(task.domain_id)} ·{" "}
                {memberName(task.assigned_to)} ·{" "}
                {task.due_date
                  ? `Due ${task.due_date}`
                  : "No deadline"}
              </p>

              {task.description && (
                <p className="mt-1 text-xs text-slate-400">
                  {task.description}
                </p>
              )}

              {task.review_comment && (
                <p className="mt-2 rounded-lg bg-slate-800/70 p-2 text-xs text-slate-200">
                  <b>Review feedback:</b> {task.review_comment}
                </p>
              )}
            </div>

            <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              {statusLabel[task.status] || task.status}
            </span>

            <b className="text-sm">+{task.points} pts</b>

            {canReview && task.status === "submitted" && (
              <>
                <button
                  onClick={() => {
                    const comment = window.prompt(
                      "Optional approval feedback:",
                      ""
                    );

                    if (comment === null) return;

                    onApprove(task, "approved", comment);
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                >
                  Approve
                </button>

                <button
                  onClick={() => {
                    const comment = window.prompt(
                      "Please enter feedback for the member:",
                      ""
                    );

                    if (comment === null) return;

                    if (!comment.trim()) {
                      window.alert(
                        "Please enter a review comment before returning this task."
                      );
                      return;
                    }

                    onApprove(task, "rejected", comment);
                  }}
                  className="rounded-lg border border-red-400/40 px-3 py-2 text-xs text-red-300"
                >
                  Return
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  ) : (
    <Empty text="No tasks match the selected filters." />
  );
}