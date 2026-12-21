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

  const filteredTasks = visibleTasks.filter((task) =>
    `${task.title} ${task.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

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

  // Upload and save the logged-in user's profile photo.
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

      // Step 1: Upload the image to the avatars bucket.
      const { error: storageError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: false,
          contentType: file.type,
        });

      if (storageError) {
        throw new Error(`STORAGE UPLOAD ERROR: ${storageError.message}`);
      }

      uploadedPath = filePath;

      // Step 2: Get the public URL.
      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = publicData?.publicUrl;

      if (!avatarUrl) {
        throw new Error("Could not generate the profile photo URL.");
      }

      // Step 3: Update only the logged-in user's avatar_url.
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
        throw new Error(`PROFILE UPDATE ERROR: ${profileError.message}`);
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

      // Remove the uploaded file if saving the profile URL failed.
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("avatars")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Profile photo cleanup failed:", cleanupError);
        }
      }

      setError(e.message || "Unable to update profile photo.");
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  }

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
      setError(
        "The selected member does not belong to this domain."
      );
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

  // Only the lead assigned to the task's domain can review it.
  async function updateStatus(task, status) {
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

    try {
      const { data, error: updateError } = await supabase
        .from("club_tasks")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", task.id)
        .eq("domain_id", task.domain_id)
        .eq("status", "submitted")
        .select("*")
        .single();

      if (updateError) throw updateError;
      if (!data) throw new Error("No task was updated.");

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? data : item
        )
      );

      if (status === "approved") {
        const { data: existing, error: checkError } =
          await supabase
            .from("club_points")
            .select("id")
            .eq("task_id", task.id)
            .maybeSingle();

        if (checkError) throw checkError;

        if (!existing) {
          const { data: award, error: awardError } =
            await supabase
              .from("club_points")
              .insert({
                user_id: task.assigned_to,
                domain_id: task.domain_id,
                task_id: task.id,
                points: Number(task.points),
                reason: `Approved task: ${task.title}`,
                awarded_by: user.id,
              })
              .select("*")
              .single();

          if (awardError) throw awardError;

          setPoints((previous) => [award, ...previous]);
        }
      }

      setNotice(
        status === "approved"
          ? "Task approved successfully!"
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

  async function submitTask(task) {
    setError("");
    setNotice("");

    try {
      const { data, error: submitError } = await supabase
        .from("club_tasks")
        .update({
          status: "submitted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", task.id)
        .eq("assigned_to", user.id)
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
      <div className="min-h-screen bg-slate-950 p-8 text-white">
        <RefreshCw className="mr-2 inline animate-spin" />
        Loading TechWiz workspace...
      </div>
    );
  }

  if (!profile || !["admin", "lead"].includes(profile.role)) {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-white">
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
    <div className="min-h-screen bg-[#f5f6fb] text-slate-900 md:flex">
      <aside className="w-full shrink-0 bg-[#241047] text-white md:min-h-screen md:w-64">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <span className="rounded-xl bg-purple-500 p-2">
            <Sparkles />
          </span>
          <div>
            <b className="text-xl">TechWiz</b>
            <p className="text-xs text-purple-200">SRM Tech Club</p>
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 md:block">
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold md:mb-2 md:w-full ${
                tab === id
                  ? "bg-purple-600 text-white"
                  : "text-purple-100 hover:bg-white/10"
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="hidden p-5 md:block">
          <div className="rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 p-5">
            <Sparkles size={24} />
            <b className="mt-3 block">
              Build · Collaborate · Innovate
            </b>
            <p className="mt-2 text-xs text-purple-100">
              TechWiz Club workspace
            </p>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 md:px-9">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-purple-600">
              Lead Management & Performance Hub
            </p>
            <h1 className="mt-1 text-2xl font-black">
              {nav.find((item) => item[0] === tab)?.[1]}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={load}
              className="rounded-xl border border-slate-200 p-3"
              title="Refresh"
            >
              <RefreshCw size={18} />
            </button>

            <Avatar person={profile} size="h-11 w-11" />

            <div className="text-right">
              <b className="block text-sm">
                {profile.full_name || profile.email}
              </b>
              <span className="text-xs text-slate-500">
                {profile.role === "admin" ? "Administrator" : "Domain Lead"}
              </span>
            </div>

            <label
              className="cursor-pointer rounded-xl border border-slate-200 p-3"
              title="Change profile photo"
            >
              <Camera size={18} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={uploadProfilePhoto}
                disabled={uploadingPhoto}
              />
            </label>

            <button
              onClick={signOut}
              className="rounded-xl border border-slate-200 p-3"
              title="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-6 p-5 md:p-8">
          {error && (
            <div
              role="alert"
              className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
            >
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700"
            >
              {uploadingPhoto ? "Uploading photo..." : notice}
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Users} label="Approved members" value={members.length} />
            <Stat icon={Layers} label="Your domains" value={domains.length} />
            <Stat
              icon={ClipboardList}
              label="Open tasks"
              value={visibleTasks.filter((task) => task.status !== "approved").length}
            />
            <Stat icon={Trophy} label="Points awarded" value={totalPoints} />
          </section>

          {tab === "overview" && (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Your domains</h2>
                    <p className="text-sm text-slate-500">
                      Loaded from the TechWiz database
                    </p>
                  </div>
                  <span className="rounded-full bg-purple-50 px-3 py-1 text-sm text-purple-700">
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
                          className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                        >
                          <div className="flex items-center gap-2 text-purple-700">
                            <Layers size={18} />
                            <b>{domain.name}</b>
                          </div>
                          <p className="mt-2 min-h-10 text-sm text-slate-500">
                            {domain.description || "No description available."}
                          </p>
                          <div className="mt-4 flex justify-between text-sm">
                            <span>{domainTasks.length} tasks</span>
                            <span className="font-semibold">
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

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="mb-4 text-xl font-bold">Recent tasks</h2>
                <TaskTable
                  tasks={visibleTasks.slice(0, 6)}
                  memberName={memberName}
                  domainName={domainName}
                />
              </section>
            </>
          )}

          {tab === "tasks" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Task management</h2>
                  <p className="text-sm text-slate-500">
                    Assign work to members in your domains.
                  </p>
                </div>
                <button
                  onClick={() => setShowForm((value) => !value)}
                  className="flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-3 font-semibold text-white"
                >
                  <Plus size={18} />
                  Assign task
                </button>
              </div>

              {showForm && (
                <form
                  onSubmit={createTask}
                  className="mb-6 grid gap-4 rounded-xl bg-slate-50 p-5 md:grid-cols-2"
                >
                  <Field label="Task title">
                    <input
                      required
                      value={form.title}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                      className="control"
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
                      className="control"
                    >
                      <option value="">Select domain</option>
                      {domains.map((domain) => (
                        <option key={domain.id} value={domain.id}>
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
                        setForm({ ...form, assigned_to: e.target.value })
                      }
                      className="control"
                      disabled={!form.domain_id}
                    >
                      <option value="">Select approved member</option>
                      {assignableMembers.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.full_name || member.email}
                        </option>
                      ))}
                    </select>
                    {form.domain_id && assignableMembers.length === 0 && (
                      <p className="mt-2 text-sm text-amber-600">
                        No approved members are registered under this domain.
                      </p>
                    )}
                  </Field>

                  <Field label="Deadline">
                    <input
                      type="date"
                      value={form.due_date}
                      onChange={(e) =>
                        setForm({ ...form, due_date: e.target.value })
                      }
                      className="control"
                    />
                  </Field>

                  <Field label="Points on approval">
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      required
                      value={form.points}
                      onChange={(e) =>
                        setForm({ ...form, points: e.target.value })
                      }
                      className="control"
                    />
                  </Field>

                  <Field label="Description">
                    <textarea
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      className="control"
                      rows="2"
                    />
                  </Field>

                  <div className="flex gap-2 md:col-span-2">
                    <button
                      disabled={
                        saving ||
                        !assignableMembers.some(
                          (member) => member.id === form.assigned_to
                        )
                      }
                      className="rounded-xl bg-purple-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save task"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-xl border px-5 py-3"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="mb-4 flex items-center gap-2 rounded-xl border px-3">
                <Search size={18} className="text-slate-400" />
                <input
                  className="w-full py-3 outline-none"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <TaskTable
                tasks={filteredTasks}
                memberName={memberName}
                domainName={domainName}
              />
            </section>
          )}

          {tab === "approvals" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Your domain task approvals
                  </h2>
                  <p className="text-sm text-slate-500">
                    Review submissions from members in your assigned domains.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                  {visibleTasks.filter((task) => task.status === "submitted").length} awaiting review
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

          {tab === "points" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-8 text-xl font-bold">
                Points history & leaderboard
              </h2>

              {leaderboard.length > 0 ? (
                <>
                  {/* TOP THREE PODIUM */}
                  <div className="mb-10 grid grid-cols-3 items-end gap-3 sm:gap-8">
                    {/* SECOND PLACE */}
                    {leaderboard[1] ? (
                      <div className="flex flex-col items-center text-center">
                        <span className="mb-3 text-2xl">🥈</span>

                        <div className="rounded-full border-4 border-slate-300 p-1 shadow-md">
                          <Avatar
                            person={leaderboard[1]}
                            size="h-16 w-16 sm:h-24 sm:w-24"
                          />
                        </div>

                        <h3 className="mt-3 max-w-full truncate font-bold">
                          {leaderboard[1].full_name || leaderboard[1].email}
                        </h3>

                        <p className="text-sm text-slate-500">
                          {leaderboard[1].score} pts
                        </p>

                        <div className="mt-3 w-full rounded-t-2xl bg-slate-100 py-5">
                          <b className="text-2xl text-slate-500">2</b>
                          <p className="text-xs font-semibold text-slate-500">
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
                        {leaderboard[0].full_name || leaderboard[0].email}
                      </h3>

                      <p className="font-bold text-amber-600">
                        {leaderboard[0].score} pts
                      </p>

                      <div className="mt-3 w-full rounded-t-2xl bg-amber-100 py-8">
                        <b className="text-3xl text-amber-600">1</b>
                        <p className="text-xs font-bold text-amber-700">
                          CHAMPION
                        </p>
                      </div>
                    </div>

                    {/* THIRD PLACE */}
                    {leaderboard[2] ? (
                      <div className="flex flex-col items-center text-center">
                        <span className="mb-3 text-2xl">🥉</span>

                        <div className="rounded-full border-4 border-orange-300 p-1 shadow-md">
                          <Avatar
                            person={leaderboard[2]}
                            size="h-16 w-16 sm:h-24 sm:w-24"
                          />
                        </div>

                        <h3 className="mt-3 max-w-full truncate font-bold">
                          {leaderboard[2].full_name || leaderboard[2].email}
                        </h3>

                        <p className="text-sm text-slate-500">
                          {leaderboard[2].score} pts
                        </p>

                        <div className="mt-3 w-full rounded-t-2xl bg-orange-100 py-4">
                          <b className="text-2xl text-orange-600">3</b>
                          <p className="text-xs font-semibold text-orange-700">
                            THIRD
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>

                  {/* REMAINING MEMBERS */}
                  {leaderboard.length > 3 && (
                    <div className="border-t border-slate-200 pt-6">
                      <h3 className="mb-4 font-bold">
                        Other Rankings
                      </h3>

                      <div className="space-y-3">
                        {leaderboard.slice(3).map((member, index) => (
                          <div
                            key={member.id}
                            className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
                          >
                            <span className="w-8 font-bold text-slate-500">
                              #{index + 4}
                            </span>

                            <Avatar person={member} size="h-12 w-12" />

                            <div className="min-w-0 flex-1">
                              <b className="block truncate">
                                {member.full_name || member.email}
                              </b>
                              <p className="text-xs text-slate-500">
                                {normalizeDomains(member.domains).join(", ") ||
                                  "TechWiz Member"}
                              </p>
                            </div>

                            <b className="text-purple-700">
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

              {/* AWARD HISTORY - EXISTING FUNCTIONALITY */}
              <h3 className="mb-3 mt-8 font-bold">Award history</h3>

              {points.map((point) => (
                <div
                  key={point.id}
                  className="flex justify-between gap-3 border-b py-3 text-sm"
                >
                  <span>
                    {point.reason || "Task points"} · {memberName(point.user_id)}
                  </span>
                  <b className="text-emerald-700">+{point.points}</b>
                </div>
              ))}
            </section>
          )}

          {tab === "performance" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold">
                  Domain-wise task performance
                </h2>
                <p className="text-sm text-slate-500">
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
                      ? Math.round((approved / domainTasks.length) * 100)
                      : 0;

                    const domainPoints = points
                      .filter((point) => point.domain_id === domain.id)
                      .reduce(
                        (sum, point) => sum + Number(point.points || 0),
                        0
                      );

                    const lead = teamLeads.find(
                      (person) => person.id === domain.lead_id
                    );

                    return (
                      <div
                        key={domain.id}
                        className="rounded-xl border border-slate-200 p-5"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar person={lead} />
                            <div>
                              <h3 className="font-bold">{domain.name}</h3>
                              <p className="text-xs text-slate-500">
                                {lead?.full_name || "Lead not assigned"}
                              </p>
                            </div>
                          </div>
                          <b className="text-lg">{completion}% complete</b>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${completion}%` }}
                          />
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                          <Metric label="Total tasks" value={domainTasks.length} />
                          <Metric label="Approved" value={approved} />
                          <Metric label="Awaiting review" value={submitted} />
                          <Metric label="Pending" value={pending} />
                          <Metric label="Returned" value={rejected} />
                          <Metric label="Points" value={domainPoints} />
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

          {tab === "members" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-xl font-bold">
                Team leads and approved members
              </h2>

              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <Crown size={18} />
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
                      className="rounded-xl border p-4"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar person={lead} size="h-14 w-14" />
                        <div className="min-w-0 flex-1">
                          <b className="block truncate">
                            {lead.full_name || lead.email}
                          </b>
                          <p className="text-xs text-slate-500">
                            {leadDomains.map((domain) => domain.name).join(", ")}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {teamSize} team members
                          </p>
                        </div>
                        <Crown size={18} className="text-amber-500" />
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
                    className="flex items-center gap-3 rounded-xl border p-4"
                  >
                    <Avatar person={member} size="h-12 w-12" />
                    <div className="min-w-0">
                      <b className="block truncate">
                        {member.full_name || "Unnamed member"}
                      </b>
                      <span className="text-xs text-slate-500">
                        {member.email} · Member
                      </span>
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

function Avatar({ person, size = "h-10 w-10" }) {
  const initials = (
    person?.full_name || person?.email || "U"
  ).trim().charAt(0).toUpperCase();

  if (person?.avatar_url) {
    return (
      <img
        src={person.avatar_url}
        alt={person.full_name || "Profile photo"}
        className={`${size} shrink-0 rounded-full border border-slate-200 object-cover`}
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

function Metric({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <b className="mt-1 block text-lg">{value}</b>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
      <span className="rounded-xl bg-purple-50 p-3 text-purple-700">
        <Icon size={24} />
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <b className="text-2xl">{value}</b>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function Empty({ text }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

function TaskTable({
  tasks,
  memberName,
  domainName,
  canReview = false,
  onApprove,
}) {
  return tasks.length ? (
    <div className="space-y-3">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4"
        >
          <div className="min-w-0 flex-1">
            <b>{task.title}</b>
            <p className="mt-1 text-xs text-slate-500">
              {domainName(task.domain_id)} · {memberName(task.assigned_to)} ·{" "}
              {task.due_date ? `Due ${task.due_date}` : "No deadline"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {task.description}
            </p>
          </div>

          <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
            {statusLabel[task.status] || task.status}
          </span>

          <b className="text-sm">+{task.points} pts</b>

          {canReview && task.status === "submitted" && (
            <>
              <button
                onClick={() => onApprove(task, "approved")}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
              >
                Approve
              </button>
              <button
                onClick={() => onApprove(task, "rejected")}
                className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700"
              >
                Return
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  ) : (
    <Empty text="No tasks have been created yet." />
  );
}