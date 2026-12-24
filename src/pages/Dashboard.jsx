import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  LogOut,
  User,
  Camera,
  ShieldCheck,
  Clock,
  Pencil,
  ClipboardList,
  Trophy,
  Send,
  RefreshCw,
  Bell,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  X,
  Search,
} from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [points, setPoints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardAvailable, setLeaderboardAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [taskLoading, setTaskLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [taskSearch, setTaskSearch] = useState("");

  // Controls which dashboard page is visible
  const [activeSection, setActiveSection] = useState("overview");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [submissionForms, setSubmissionForms] = useState({});
  const [openSubmission, setOpenSubmission] = useState(null);

  // LOAD DASHBOARD DATA
  const loadDashboard = useCallback(async () => {
    setError("");

    const {
      data: sessionData,
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      navigate("/login", { replace: true });
      return;
    }

    const userId = sessionData.session.user.id;

    const { data: profileData, error: profileError } =
      await supabase
        .from("profiles")
        .select(
          "id, full_name, email, avatar_url, role, membership_status, domains"
        )
        .eq("id", userId)
        .single();

    if (profileError) {
      console.error(profileError);
      setError("Unable to load your profile.");
      return;
    }

    setProfile(profileData);

    const [
      taskResult,
      pointsResult,
      leaderboardPointsResult,
      leaderboardProfilesResult,
      notificationsResult,
    ] = await Promise.all([
      supabase
        .from("club_tasks")
        .select(`
          id,
          title,
          description,
          domain_id,
          assigned_to,
          due_date,
          points,
          status,
          created_at,
          updated_at,
          submission_note,
          submission_url,
          submitted_at,
          domains (
            name
          )
        `)
        .eq("assigned_to", userId)
        .order("created_at", { ascending: false }),

      supabase
        .from("club_points")
        .select("id, points, reason, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),

      supabase
        .from("club_points")
        .select("user_id, points"),

      supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role, membership_status")
        .eq("membership_status", "approved"),

      supabase
        .from("notifications")
        .select(
          "id, type, title, message, related_task_id, is_read, created_at"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (taskResult.error) {
      console.error("Task loading error:", taskResult.error);
      setError(
        "Unable to load your tasks: " + taskResult.error.message
      );
    } else {
      setTasks(taskResult.data || []);
    }

    if (pointsResult.error) {
      console.error("Points loading error:", pointsResult.error);
    } else {
      setPoints(pointsResult.data || []);
    }

    if (notificationsResult.error) {
      console.error(
        "Notifications loading error:",
        notificationsResult.error
      );
      setNotifications([]);
    } else {
      setNotifications(notificationsResult.data || []);
    }

    // BUILD LEADERBOARD
    if (
      leaderboardPointsResult.error ||
      leaderboardProfilesResult.error
    ) {
      console.warn(
        "Leaderboard is unavailable. Check Supabase SELECT policies:",
        leaderboardPointsResult.error ||
          leaderboardProfilesResult.error
      );

      setLeaderboard([]);
      setLeaderboardAvailable(false);
    } else {
      const totals = (
        leaderboardPointsResult.data || []
      ).reduce((map, row) => {
        map[row.user_id] =
          (map[row.user_id] || 0) + Number(row.points || 0);

        return map;
      }, {});

      const rankedMembers = (
        leaderboardProfilesResult.data || []
      )
        .filter((member) => member.role === "member")
        .map((member) => ({
          id: member.id,
          name: member.full_name || "TechWiz Member",
          avatar_url: member.avatar_url || null,
          points: totals[member.id] || 0,
        }))
        .sort(
          (a, b) =>
            b.points - a.points ||
            a.name.localeCompare(b.name)
        );

      setLeaderboard(rankedMembers);
      setLeaderboardAvailable(true);
    }
  }, [navigate]);

  // INITIALIZE DASHBOARD
  useEffect(() => {
    let mounted = true;

    async function initialize() {
      setLoading(true);
      await loadDashboard();

      if (mounted) {
        setLoading(false);
      }
    }

    initialize();

    const {
      data: authListener,
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        navigate("/login", { replace: true });
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadDashboard, navigate]);

  // REAL-TIME UPDATES
  useEffect(() => {
    if (!profile?.id) return;

    const userId = profile.id;

    const channel = supabase
      .channel(`member-dashboard-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "club_tasks",
          filter: `assigned_to=eq.${userId}`,
        },
        () => loadDashboard()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "club_points",
          filter: `user_id=eq.${userId}`,
        },
        () => loadDashboard()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => loadDashboard()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, loadDashboard]);

  // MARK ONE NOTIFICATION AS READ
  const markNotificationRead = async (notificationId) => {
    const { error: readError } = await supabase.rpc(
      "mark_my_notification_read",
      { p_notification_id: notificationId }
    );

    if (readError) {
      console.error("Mark notification read error:", readError);
      setError(
        "Unable to update this notification. Please try again."
      );
      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.id === notificationId
          ? { ...item, is_read: true }
          : item
      )
    );
  };

  // MARK ALL NOTIFICATIONS AS READ
  const markAllNotificationsRead = async () => {
    const { error: readError } = await supabase.rpc(
      "mark_all_my_notifications_read"
    );

    if (readError) {
      console.error("Mark all notifications read error:", readError);
      setError(
        "Unable to mark notifications as read. Please try again."
      );
      return;
    }

    setNotifications((current) =>
      current.map((item) => ({ ...item, is_read: true }))
    );
  };

  // REFRESH DASHBOARD
  const refreshDashboard = async () => {
    setTaskLoading(true);
    setSuccess("");

    try {
      await loadDashboard();
    } finally {
      setTaskLoading(false);
    }
  };

  // UPLOAD MEMBER PROFILE PHOTO
  const uploadProfilePhoto = async (event) => {
    const file = event.target.files?.[0];

    if (!file || !profile?.id) return;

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
      setError("Photo must be 1 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    setError("");
    setSuccess("");

    try {
      const extension = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      }[file.type];

      const filePath = `${profile.id}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: false,
          contentType: file.type,
          cacheControl: "3600",
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = publicData.publicUrl;

      const { error: profileError } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", profile.id);

      if (profileError) {
        const { error: cleanupError } = await supabase.storage
          .from("avatars")
          .remove([filePath]);

        if (cleanupError) {
          console.error("Photo cleanup error:", cleanupError);
        }

        throw profileError;
      }

      setProfile((current) => ({
        ...current,
        avatar_url: avatarUrl,
      }));

      setLeaderboard((current) =>
        current.map((member) =>
          member.id === profile.id
            ? { ...member, avatar_url: avatarUrl }
            : member
        )
      );

      setSuccess(
        "Your profile photo has been updated successfully!"
      );
    } catch (err) {
      console.error("Profile photo upload error:", err);
      setError(err.message || "Unable to upload profile photo.");
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    navigate("/login", { replace: true });
  };

  // UPDATE SUBMISSION FORM
  const updateSubmissionForm = (taskId, field, value) => {
    setSubmissionForms((previous) => ({
      ...previous,
      [taskId]: {
        ...previous[taskId],
        [field]: value,
      },
    }));
  };

  // SUBMIT TASK
  const submitTask = async (task) => {
    const form = submissionForms[task.id] || {};

    const note = (form.note || "").trim();
    const url = (form.url || "").trim();

    if (!note) {
      setError("Please describe the work you completed.");
      return;
    }

    if (url) {
      try {
        const parsedUrl = new URL(url);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid URL");
        }
      } catch {
        setError(
          "Please enter a valid HTTP or HTTPS project link."
        );
        return;
      }
    }

    setSubmittingId(task.id);
    setError("");
    setSuccess("");

    try {
      const { data: sessionData } =
        await supabase.auth.getSession();

      if (!sessionData.session) {
        navigate("/login", { replace: true });
        return;
      }

      const { data, error: updateError } = await supabase
        .from("club_tasks")
        .update({
          status: "submitted",
          submission_note: note,
          submission_url: url || null,
          submitted_at: new Date().toISOString(),
        })
        .eq("id", task.id)
        .eq("assigned_to", sessionData.session.user.id)
        .in("status", ["pending", "rejected"])
        .select("id")
        .maybeSingle();

      if (updateError) {
        throw updateError;
      }

      if (!data) {
        throw new Error(
          "This task could not be submitted. It may already have been submitted or its status has changed."
        );
      }

      setSuccess(
        `"${task.title}" has been submitted successfully!`
      );

      setOpenSubmission(null);

      setSubmissionForms((previous) => ({
        ...previous,
        [task.id]: {
          note: "",
          url: "",
        },
      }));

      await loadDashboard();
    } catch (err) {
      console.error("Task submission error:", err);
      setError(err.message || "Unable to submit your task.");
    } finally {
      setSubmittingId(null);
    }
  };

  // TOTAL POINTS
  const totalPoints = points.reduce(
    (total, item) => total + Number(item.points || 0),
    0
  );

  // ASSIGNED DOMAINS
  const assignedDomains = (() => {
    const value = profile?.domains;

    if (Array.isArray(value)) return value;

    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);

        return Array.isArray(parsed)
          ? parsed
          : value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
      } catch {
        return value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      }
    }

    return [];
  })();

  // LEADERBOARD RANK
  const myLeaderboardEntry = leaderboard.find(
    (member) => member.id === profile?.id
  );

  const myRank = myLeaderboardEntry
    ? leaderboard.findIndex((member) => member.id === profile.id) + 1
    : null;

  // UNREAD NOTIFICATION COUNTER
  const unreadNotificationCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  // ACTIVITY TIMELINE
  const activityTimeline = [
    ...tasks.map((task) => ({
      id: `created-${task.id}`,
      title: "Task assigned",
      description: `You received "${task.title}".`,
      date: task.created_at,
      color: "bg-cyan-400",
    })),

    ...tasks
      .filter((task) => task.submitted_at)
      .map((task) => ({
        id: `submitted-${task.id}`,
        title: "Work submitted",
        description: `You submitted "${task.title}" for review.`,
        date: task.submitted_at,
        color: "bg-blue-400",
      })),

    ...tasks
      .filter((task) => task.status === "approved")
      .map((task) => ({
        id: `approved-${task.id}`,
        title: "Task approved",
        description: `"${task.title}" was approved.`,
        date: task.updated_at || task.submitted_at,
        color: "bg-green-400",
      })),

    ...tasks
      .filter((task) => task.status === "rejected")
      .map((task) => ({
        id: `rejected-${task.id}`,
        title: "Revision requested",
        description: `Changes were requested for "${task.title}".`,
        date: task.updated_at || task.submitted_at,
        color: "bg-red-400",
      })),

    ...points.map((item) => ({
      id: `points-${item.id}`,
      title: "Points earned",
      description: item.reason || `You earned ${item.points} points.`,
      date: item.created_at,
      color: "bg-purple-400",
      points: item.points,
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  // TASK COUNTS
  const pendingTasks = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const submittedTasks = tasks.filter(
    (task) => task.status === "submitted"
  ).length;

  const approvedTasks = tasks.filter(
    (task) => task.status === "approved"
  ).length;

  const rejectedTasks = tasks.filter(
    (task) => task.status === "rejected"
  ).length;

  const filteredTasks = tasks.filter((task) => {
    const query = taskSearch.toLowerCase();

    return (
      task.title?.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.domains?.name?.toLowerCase().includes(query)
    );
  });

  const statusStyle = {
    pending: "bg-yellow-400/10 text-yellow-300",
    submitted: "bg-blue-400/10 text-blue-300",
    approved: "bg-green-400/10 text-green-300",
    rejected: "bg-red-400/10 text-red-300",
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B17] text-cyan-400">
        <div className="text-center">
          <RefreshCw size={30} className="mx-auto mb-4 animate-spin" />
          <p className="text-sm font-semibold">
            Loading TechWiz dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#070B17] p-6 text-white">
        <p>We couldn't load your profile.</p>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <button
          onClick={handleLogout}
          className="text-cyan-400"
        >
          Sign out
        </button>
      </div>
    );
  }
    return (
    <div className="min-h-screen bg-[#070B17] text-white">
      <div className="min-h-screen lg:flex">

        {/* SIDEBAR */}
        <aside className="border-b border-white/10 bg-[#0B1425] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-screen lg:w-[298px] lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-white/10">

          <div className="flex items-center gap-4 border-b border-white/10 px-6 py-6">
  {/* Official circular TechWiz emblem */}
  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-purple-400 bg-[#160d2b] shadow-[0_0_25px_rgba(168,85,247,0.35)]">
    <img
      src="/techwiz-logo.png"
      alt="Official TechWiz wizard emblem"
      className="h-full w-full rounded-full object-cover object-center"
    />
  </div>

  {/* Brand text */}
  <div className="min-w-0">
    <h2 className="text-xl font-extrabold tracking-tight text-white">
      TECHWIZ
    </h2>

    <p className="mt-1 whitespace-nowrap text-xs font-bold text-cyan-300">
      Build · Collaborate · Innovate
    </p>
  </div>
</div>

          {/* NAVIGATION LABEL */}
          <div className="px-7 pt-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Workspace
            </p>
          </div>

          {/* SIDEBAR NAVIGATION */}
          <nav className="flex gap-2 overflow-x-auto px-4 py-4 lg:flex-1 lg:flex-col lg:overflow-visible">

            {[
              {
                id: "overview",
                label: "Overview",
                icon: ClipboardList,
              },
              {
                id: "my-tasks",
                label: "My Tasks",
                icon: ClipboardList,
              },
              {
                id: "my-points",
                label: "My Points",
                icon: Trophy,
              },
              {
                id: "recent-activity",
                label: "Activity",
                icon: Clock,
              },
              {
                id: "club-leaderboard",
                label: "Leaderboard",
                icon: Trophy,
              },
              {
                id: "my-profile",
                label: "My Profile",
                icon: User,
              },
              {
                id: "notifications-center",
                label: "Notifications",
                icon: Bell,
              },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setNotificationOpen(false);
                    setError("");
                    setSuccess("");
                  }}
                  className={`flex shrink-0 items-center gap-4 rounded-2xl px-4 py-4 text-left text-sm font-semibold transition ${
                    isActive
                      ? "border border-cyan-400/10 bg-cyan-400/10 text-cyan-300"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={21} />

                  <span>{item.label}</span>

                  {isActive && (
                    <span className="ml-auto text-lg">›</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* SIDEBAR MESSAGE */}
          <div className="mx-4 mb-5 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.05] p-5">
            <p className="font-bold text-cyan-300">
              Keep growing!
            </p>

            <p className="mt-2 text-xs leading-6 text-slate-400">
              Complete your tasks and earn points to climb the leaderboard.
            </p>
          </div>

          {/* LOGOUT - ALWAYS VISIBLE */}
<div className="mt-auto shrink-0 border-t border-white/10 bg-[#0B1425] p-5">
  <button
    onClick={handleLogout}
    className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-300"
  >
    <LogOut size={20} />
    Sign out
  </button>
</div>
</aside>

        {/* MAIN CONTENT */}
        <div className="min-w-0 flex-1 lg:ml-[298px]">

          {/* TOP HEADER */}
          <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070B17]/95 backdrop-blur-xl">
            <div className="flex min-h-[90px] items-center justify-between gap-4 px-5 sm:px-8">

              <div>
                <h1 className="text-xl font-black sm:text-2xl">
                  {{
                    overview: "Member Dashboard",
                    "my-tasks": "My Tasks",
                    "my-points": "My Points",
                    "recent-activity": "Activity",
                    "club-leaderboard": "Leaderboard",
                    "my-profile": "My Profile",
                    "notifications-center": "Notifications",
                  }[activeSection]}
                </h1>

                <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                  {{
                    overview: "Your TechWiz activity and progress",
                    "my-tasks": "Manage and submit your assigned work",
                    "my-points": "Track points earned through your work",
                    "recent-activity": "Your latest TechWiz activity",
                    "club-leaderboard": "See how you rank among club members",
                    "my-profile": "Manage your member profile and membership",
                    "notifications-center": "Updates and messages from your club",
                  }[activeSection]}
                </p>
              </div>

              <div className="flex items-center gap-3">

                {/* REFRESH */}
                <button
                  onClick={refreshDashboard}
                  disabled={taskLoading}
                  title="Refresh dashboard"
                  className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300 disabled:opacity-50"
                >
                  <RefreshCw
                    size={19}
                    className={taskLoading ? "animate-spin" : ""}
                  />
                </button>

                {/* NOTIFICATION DROPDOWN */}
                <div className="relative">
                  <button
                    onClick={() =>
                      setNotificationOpen(!notificationOpen)
                    }
                    title="Notifications"
                    className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
                  >
                    <Bell size={19} />

                    {unreadNotificationCount > 0 && (
                      <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-cyan-400 px-1 text-[10px] font-black text-[#06101D]">
                        {unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {notificationOpen && (
                    <div className="absolute right-0 top-14 z-50 w-[min(340px,calc(100vw-32px))] rounded-2xl border border-white/10 bg-[#101B30] p-4 shadow-2xl">

                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">
                          Notifications
                        </h3>

                        <button
                          onClick={() => setNotificationOpen(false)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X size={17} />
                        </button>
                      </div>

                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                          {notifications.slice(0, 6).map((item) => (
                            <button
                              key={item.id}
                              onClick={() =>
                                markNotificationRead(item.id)
                              }
                              className={`block w-full rounded-xl border p-3 text-left ${
                                item.is_read
                                  ? "border-white/5 bg-white/[0.02]"
                                  : "border-cyan-400/20 bg-cyan-400/[0.06]"
                              }`}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold">
                                  {item.title}
                                </span>

                                {!item.is_read && (
                                  <span className="h-2 w-2 rounded-full bg-cyan-400" />
                                )}
                              </span>

                              <span className="mt-1 block text-xs text-slate-400">
                                {item.message}
                              </span>

                              <span className="mt-2 block text-[10px] text-slate-500">
                                {new Date(
                                  item.created_at
                                ).toLocaleString()}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        onClick={() => {
                          setNotificationOpen(false);
                          setActiveSection("notifications-center");
                        }}
                        className="mt-3 w-full rounded-xl border border-white/10 py-2 text-xs font-bold text-cyan-300 hover:border-cyan-400/30"
                      >
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>

               {/* PROFILE WITH QUICK CAMERA UPLOAD */}
<div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.02] px-2 py-2 sm:px-3">

  <div className="group relative">
    {profile.avatar_url ? (
      <img
        src={profile.avatar_url}
        alt={profile.full_name || "Profile"}
        className="h-9 w-9 rounded-xl border border-cyan-400/50 object-cover"
      />
    ) : (
      <div className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 font-bold text-cyan-300">
        {(profile.full_name || "U")
          .charAt(0)
          .toUpperCase()}
      </div>
    )}

    <label
      title="Change profile photo"
      className="absolute inset-0 grid cursor-pointer place-items-center rounded-xl bg-black/70 text-white opacity-0 transition group-hover:opacity-100"
    >
      <Camera size={17} />

      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={uploadProfilePhoto}
        disabled={uploadingPhoto}
      />
    </label>
  </div>

  <div className="hidden sm:block">
    <p className="max-w-32 truncate text-sm font-bold">
      {profile.full_name || "Member"}
    </p>

    {uploadingPhoto && (
      <p className="text-[10px] text-cyan-300">
        Uploading...
      </p>
    )}
  </div>
</div>
              </div>
            </div>
          </header>

          {/* PAGE CONTENT */}
          <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

            {/* OVERVIEW PAGE */}
            {activeSection === "overview" && (
              <section id="overview">

                {/* WELCOME BANNER */}
                <div className="relative overflow-hidden rounded-[28px] border border-cyan-400/15 bg-gradient-to-br from-[#10263C] via-[#111A35] to-[#292044] p-7 sm:p-10">

                  <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

                  <div className="relative flex flex-col justify-between gap-8 xl:flex-row xl:items-center">

                    <div className="max-w-3xl">
                      <p className="text-sm font-black uppercase tracking-wide text-cyan-300">
                        TECHWIZ CLUB • MEMBER SPACE
                      </p>

                      <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl lg:text-[42px]">
                        Welcome back,{" "}
                        <span className="text-cyan-300">
                          {profile.full_name || "Member"}
                        </span>
                        !
                      </h2>

                      <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
                        Stay on top of your assigned work, track your achievements and keep moving up the leaderboard.
                      </p>

                      <div className="mt-7 flex flex-wrap gap-3">

                        <button
                          onClick={() => setActiveSection("my-tasks")}
                          className="inline-flex items-center gap-3 rounded-xl bg-cyan-400 px-6 py-4 text-sm font-black text-[#06101D] transition hover:bg-cyan-300"
                        >
                          View my tasks
                          <span className="text-lg">›</span>
                        </button>

                        <button
                          onClick={() =>
                            setActiveSection("club-leaderboard")
                          }
                          className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.05] px-6 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                        >
                          <Trophy size={19} />
                          Leaderboard
                        </button>
                      </div>
                    </div>

                    {/* CURRENT RANK */}
                    <div className="flex min-w-[250px] items-center gap-4 rounded-2xl border border-white/10 bg-[#10172D]/60 p-5 backdrop-blur">

                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                        <Trophy size={34} />
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Your current rank
                        </p>

                        <p className="mt-1 text-3xl font-black">
                          {myRank ? `#${myRank}` : "—"}
                        </p>

                        <p className="text-xs text-slate-400">
                          Club leaderboard
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* STATISTICS */}
                <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                  {[
                    {
                      label: "Total tasks",
                      value: tasks.length,
                      note: "All assigned",
                      icon: ClipboardList,
                      color: "text-cyan-300",
                      bg: "bg-cyan-400/10",
                    },
                    {
                      label: "Pending tasks",
                      value: pendingTasks,
                      note: "Need attention",
                      icon: Clock,
                      color: "text-yellow-300",
                      bg: "bg-yellow-400/10",
                    },
                    {
                      label: "Approved tasks",
                      value: approvedTasks,
                      note: "Completed",
                      icon: CheckCircle,
                      color: "text-emerald-300",
                      bg: "bg-emerald-400/10",
                    },
                    {
                      label: "Total points",
                      value: totalPoints,
                      note: "Your achievement",
                      icon: Trophy,
                      color: "text-violet-300",
                      bg: "bg-violet-400/10",
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-white/10 bg-[#0D1728] p-6 transition hover:-translate-y-1 hover:border-cyan-400/20"
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className={`grid h-14 w-14 place-items-center rounded-2xl ${stat.bg} ${stat.color}`}
                          >
                            <Icon size={25} />
                          </div>

                          <span className="text-xs text-slate-500">
                            {stat.note}
                          </span>
                        </div>

                        <p className="mt-6 text-4xl font-black">
                          {stat.value}
                        </p>

                        <p className="mt-2 text-sm text-slate-400">
                          {stat.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* OTHER DASHBOARD PAGES CONTINUE IN PART 3 */}
                        {/* OTHER DASHBOARD PAGES */}
            <div className="mt-8 grid grid-cols-1 items-start gap-6">

              <div className="min-w-0 space-y-6">

                {/* MY TASKS PAGE */}
                {activeSection === "my-tasks" && (
                  <section
                    id="my-tasks"
                    className="rounded-2xl border border-white/10 bg-[#0D1728] p-5 sm:p-7"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-black">
                          My Tasks
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                          View your assigned tasks and submit completed work.
                        </p>
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search
                          size={18}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                          type="text"
                          value={taskSearch}
                          onChange={(e) => setTaskSearch(e.target.value)}
                          placeholder="Search your tasks..."
                          className="w-full rounded-xl border border-white/10 bg-[#080E1D] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                        />
                      </div>
                    </div>

                    {/* TASK STATUS SUMMARY */}
                    <div className="mt-6 flex flex-wrap gap-2">
                      <span className="rounded-lg bg-yellow-400/10 px-3 py-2 text-xs font-bold text-yellow-300">
                        {pendingTasks} Pending
                      </span>

                      <span className="rounded-lg bg-blue-400/10 px-3 py-2 text-xs font-bold text-blue-300">
                        {submittedTasks} Submitted
                      </span>

                      <span className="rounded-lg bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300">
                        {approvedTasks} Approved
                      </span>

                      <span className="rounded-lg bg-rose-400/10 px-3 py-2 text-xs font-bold text-rose-300">
                        {rejectedTasks} Revision requested
                      </span>
                    </div>

                    {/* ERROR MESSAGE */}
                    {error && (
                      <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm text-rose-300">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <p>{error}</p>

                        <button
                          onClick={() => setError("")}
                          className="ml-auto"
                          aria-label="Dismiss error"
                        >
                          <X size={17} />
                        </button>
                      </div>
                    )}

                    {/* SUCCESS MESSAGE */}
                    {success && (
                      <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-300">
                        <CheckCircle size={18} className="mt-0.5 shrink-0" />
                        <p>{success}</p>

                        <button
                          onClick={() => setSuccess("")}
                          className="ml-auto"
                          aria-label="Dismiss message"
                        >
                          <X size={17} />
                        </button>
                      </div>
                    )}

                    {/* TASK LIST */}
                    {filteredTasks.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-white/15 px-5 py-12 text-center">
                        <ClipboardList
                          size={35}
                          className="mx-auto text-slate-500"
                        />

                        <p className="mt-3 font-semibold text-slate-300">
                          {tasks.length === 0
                            ? "No tasks assigned yet."
                            : "No matching tasks found."}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {tasks.length === 0
                            ? "Tasks will appear here when your domain lead assigns them."
                            : "Try another search term."}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-4">
                        {filteredTasks.map((task) => {
                          const form = submissionForms[task.id] || {
                            note: "",
                            url: "",
                          };

                          const canSubmit =
                            task.status === "pending" ||
                            task.status === "rejected";

                          return (
                            <article
                              key={task.id}
                              id={`task-${task.id}`}
                              className="rounded-xl border border-white/10 bg-[#080E1D] p-5 transition hover:border-cyan-400/20"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <h3 className="font-bold text-white">
                                    {task.title}
                                  </h3>

                                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-400">
                                    {task.description ||
                                      "No additional description provided."}
                                  </p>

                                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                                    <span>
                                      Domain:{" "}
                                      <span className="text-cyan-300">
                                        {task.domains?.name ||
                                          "Not specified"}
                                      </span>
                                    </span>

                                    <span>
                                      Due: {task.due_date || "Not specified"}
                                    </span>

                                    <span>
                                      {task.points ?? 0} points
                                    </span>
                                  </div>
                                </div>

                                <span
                                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold capitalize ${
                                    statusStyle[task.status] ||
                                    "bg-slate-400/10 text-slate-300"
                                  }`}
                                >
                                  {task.status}
                                </span>
                              </div>

                              {/* SUBMISSION DETAILS */}
                              {task.submission_note && (
                                <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.025] p-4">
                                  <p className="text-xs font-bold text-slate-300">
                                    Your submission
                                  </p>

                                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">
                                    {task.submission_note}
                                  </p>

                                  {task.submission_url && (
                                    <a
                                      href={task.submission_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-cyan-300 hover:underline"
                                    >
                                      <ExternalLink size={13} />
                                      View submitted project
                                    </a>
                                  )}
                                </div>
                              )}

                              {task.status === "rejected" && (
                                <div className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-300">
                                  Changes requested. Update your submission and send it again.
                                </div>
                              )}

                              {/* SUBMISSION BUTTON */}
                              {canSubmit && (
                                <div className="mt-5">
                                  <button
                                    onClick={() =>
                                      setOpenSubmission(
                                        openSubmission === task.id
                                          ? null
                                          : task.id
                                      )
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 px-4 py-2.5 text-xs font-bold text-cyan-300 transition hover:bg-cyan-400/10"
                                  >
                                    <Pencil size={14} />

                                    {task.status === "rejected"
                                      ? "Update and resubmit"
                                      : "Submit completed work"}
                                  </button>

                                  {openSubmission === task.id && (
                                    <div className="mt-4 space-y-4 rounded-xl border border-white/10 bg-[#0D1728] p-5">
                                      <div>
                                        <label
                                          htmlFor={`note-${task.id}`}
                                          className="mb-2 block text-xs font-semibold text-slate-300"
                                        >
                                          Describe your completed work
                                        </label>

                                        <textarea
                                          id={`note-${task.id}`}
                                          rows={3}
                                          value={form.note}
                                          onChange={(e) =>
                                            updateSubmissionForm(
                                              task.id,
                                              "note",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Explain what you completed..."
                                          className="w-full rounded-lg border border-white/10 bg-[#080E1D] p-3 text-sm text-white outline-none focus:border-cyan-400"
                                        />
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`url-${task.id}`}
                                          className="mb-2 block text-xs font-semibold text-slate-300"
                                        >
                                          Project link (optional)
                                        </label>

                                        <input
                                          id={`url-${task.id}`}
                                          type="url"
                                          value={form.url}
                                          onChange={(e) =>
                                            updateSubmissionForm(
                                              task.id,
                                              "url",
                                              e.target.value
                                            )
                                          }
                                          placeholder="https://github.com/..."
                                          className="w-full rounded-lg border border-white/10 bg-[#080E1D] p-3 text-sm text-white outline-none focus:border-cyan-400"
                                        />
                                      </div>

                                      <div className="flex flex-wrap gap-2">
                                        <button
                                          onClick={() => submitTask(task)}
                                          disabled={submittingId === task.id}
                                          className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-black text-[#06101D] transition hover:bg-cyan-300 disabled:opacity-50"
                                        >
                                          <Send size={14} />

                                          {submittingId === task.id
                                            ? "Submitting..."
                                            : "Confirm submission"}
                                        </button>

                                        <button
                                          onClick={() =>
                                            setOpenSubmission(null)
                                          }
                                          className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {task.status === "submitted" && (
                                <p className="mt-4 text-xs text-blue-300">
                                  Submitted and waiting for review.
                                </p>
                              )}

                              {task.status === "approved" && (
                                <p className="mt-4 text-xs text-emerald-300">
                                  Your task has been approved.
                                </p>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* MY POINTS PAGE */}
                {activeSection === "my-points" && (
                  <section
                    id="my-points"
                    className="rounded-2xl border border-violet-400/15 bg-[#0D1728] p-5 sm:p-6"
                  >
                    <div className="flex items-center gap-2">
                      <Trophy size={21} className="text-violet-300" />

                      <h2 className="text-xl font-black">
                        Points history
                      </h2>
                    </div>

                    <p className="mt-1 text-sm text-slate-400">
                      Points awarded for your approved work.
                    </p>

                    {/* TOTAL POINTS CARD */}
                    <div className="mt-5 rounded-xl border border-violet-400/15 bg-violet-400/[0.05] p-5">
                      <p className="text-xs font-semibold text-slate-400">
                        Your total points
                      </p>

                      <p className="mt-2 text-4xl font-black text-violet-300">
                        {totalPoints}
                      </p>
                    </div>

                    {points.length === 0 ? (
                      <div className="mt-5 rounded-xl border border-dashed border-white/15 p-7 text-center text-sm text-slate-500">
                        No points awarded yet.
                      </div>
                    ) : (
                      <div className="mt-5 divide-y divide-white/5">
                        {points.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-4"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-200">
                                {item.reason || "Points awarded"}
                              </p>

                              <p className="mt-1 text-[11px] text-slate-500">
                                {new Date(
                                  item.created_at
                                ).toLocaleDateString()}
                              </p>
                            </div>

                            <span className="text-sm font-black text-emerald-300">
                              +{item.points} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* ACTIVITY PAGE */}
                {activeSection === "recent-activity" && (
                  <section
                    id="recent-activity"
                    className="rounded-2xl border border-cyan-400/15 bg-[#0D1728] p-5 sm:p-6"
                  >
                    <div className="flex items-center gap-2">
                      <Clock size={21} className="text-cyan-300" />

                      <h2 className="text-xl font-black">
                        Recent activity
                      </h2>
                    </div>

                    <p className="mt-1 text-sm text-slate-400">
                      Your latest task and points activity.
                    </p>

                    {activityTimeline.length === 0 ? (
                      <div className="mt-5 rounded-xl border border-dashed border-white/15 p-7 text-center text-sm text-slate-500">
                        Your activity will appear here when you receive tasks or points.
                      </div>
                    ) : (
                      <div className="mt-6 space-y-5">
                        {activityTimeline.map((activity) => (
                          <div
                            key={activity.id}
                            className="flex gap-3"
                          >
                            <span
                              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${activity.color}`}
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-200">
                                  {activity.title}
                                </p>

                                {activity.points !== undefined && (
                                  <span className="text-xs font-bold text-emerald-300">
                                    +{activity.points} pts
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 text-xs text-slate-400">
                                {activity.description}
                              </p>

                              <p className="mt-1 text-[10px] text-slate-600">
                                {new Date(
                                  activity.date
                                ).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* LEADERBOARD PAGE */}
                {activeSection === "club-leaderboard" && (
                  <section
                    id="club-leaderboard"
                    className="rounded-2xl border border-amber-400/15 bg-[#0D1728] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Trophy size={21} className="text-amber-300" />

                        <h2 className="text-xl font-black">
                          Club leaderboard
                        </h2>
                      </div>

                      {myRank && (
                        <span className="rounded-full bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                          Your rank: #{myRank}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm text-slate-400">
                      Rankings based on points awarded for approved work.
                    </p>

                    {!leaderboardAvailable ? (
                      <p className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">
                        Leaderboard data is restricted by database permissions. Ask the project administrator to check the required Supabase read policies.
                      </p>
                    ) : leaderboard.length === 0 ? (
                      <p className="mt-5 rounded-xl border border-dashed border-white/15 p-7 text-center text-sm text-slate-500">
                        No approved members found.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-2">
                        {leaderboard.map((member, index) => (
                          <div
                            key={member.id}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                              member.id === profile.id
                                ? "border-cyan-400/30 bg-cyan-400/[0.05]"
                                : "border-white/5 bg-[#080E1D]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="w-7 text-center text-xs font-black text-amber-300">
                                #{index + 1}
                              </span>

                              {member.avatar_url ? (
                                <img
                                  src={member.avatar_url}
                                  alt={member.name}
                                  className="h-9 w-9 rounded-full border border-white/10 object-cover"
                                />
                              ) : (
                                <div className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-xs font-bold text-cyan-300">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                              )}

                              <p className="truncate text-sm font-semibold text-slate-200">
                                {member.name}
                                {member.id === profile.id ? " (You)" : ""}
                              </p>
                            </div>

                            <span className="shrink-0 text-xs font-black text-emerald-300">
                              {member.points} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* PROFILE PAGE */}
                {activeSection === "my-profile" && (
                  <>
                    <section
                      id="my-profile"
                      className="rounded-2xl border border-cyan-400/15 bg-[#0D1728] p-5 sm:p-6"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-black">
                          My profile
                        </h2>

                        <User size={20} className="text-cyan-300" />
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-4">
                        {profile.avatar_url ? (
                          <img
                            src={profile.avatar_url}
                            alt={profile.full_name || "Profile photo"}
                            className="h-20 w-20 rounded-full border-2 border-cyan-400/60 object-cover"
                          />
                        ) : (
                          <div className="grid h-20 w-20 place-items-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-2xl font-black text-cyan-300">
                            {(profile.full_name || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="text-lg font-bold">
                            {profile.full_name || "TechWiz Member"}
                          </p>

                          <p className="mt-1 text-sm text-slate-400">
                            {profile.email}
                          </p>

                          <p className="mt-1 text-xs capitalize text-cyan-300">
                            {profile.role || "Member"}
                          </p>
                        </div>
                      </div>

                      {/* PHOTO UPLOAD */}
                      <label
                        className={`mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-xs font-bold text-cyan-300 hover:bg-cyan-400/15 ${
                          uploadingPhoto
                            ? "pointer-events-none opacity-50"
                            : ""
                        }`}
                      >
                        <Camera size={15} />

                        {uploadingPhoto
                          ? "Uploading..."
                          : profile.avatar_url
                            ? "Change profile photo"
                            : "Upload profile photo"}

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={uploadProfilePhoto}
                          disabled={uploadingPhoto}
                        />
                      </label>

                      <p className="mt-2 text-[10px] text-slate-600">
                        JPG, PNG or WebP · Maximum 1 MB
                      </p>

                      <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                          <p className="text-xs text-slate-500">
                            Member role
                          </p>

                          <p className="mt-2 text-sm font-semibold capitalize text-slate-200">
                            {profile.role || "Member"}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                          <p className="text-xs text-slate-500">
                            Membership status
                          </p>

                          <p className="mt-2 text-sm font-semibold capitalize text-cyan-300">
                            {profile.membership_status || "Unknown"}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 sm:col-span-2">
                          <p className="text-xs text-slate-500">
                            Assigned domains
                          </p>

                          <p className="mt-2 text-sm font-semibold text-cyan-300">
                            {assignedDomains.length
                              ? assignedDomains.join(", ")
                              : "Not assigned yet"}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => navigate("/edit-profile")}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-xs font-black text-[#06101D] transition hover:bg-cyan-300"
                      >
                        <Pencil size={14} />
                        Edit profile
                      </button>
                    </section>

                    {/* MEMBERSHIP DETAILS */}
                    <section className="rounded-2xl border border-violet-400/15 bg-[#0D1728] p-5 sm:p-6">
                      <div className="flex items-center gap-2">
                        {profile.membership_status === "approved" ? (
                          <ShieldCheck
                            size={20}
                            className="text-emerald-300"
                          />
                        ) : (
                          <Clock
                            size={20}
                            className="text-amber-300"
                          />
                        )}

                        <h2 className="text-xl font-black">
                          Membership
                        </h2>
                      </div>

                      <p className="mt-4 inline-flex rounded-full bg-white/5 px-3 py-1.5 text-xs font-bold capitalize text-cyan-300">
                        {profile.membership_status || "Unknown"}
                      </p>

                      <p className="mt-3 text-sm leading-6 text-slate-400">
                        {profile.membership_status === "pending"
                          ? "Your membership application is waiting for admin approval."
                          : profile.membership_status === "approved"
                            ? "Your TechWiz membership is approved."
                            : "Please contact the club administrators for membership details."}
                      </p>
                    </section>
                  </>
                )}

                {/* NOTIFICATIONS PAGE */}
                {activeSection === "notifications-center" && (
                  <section
                    id="notifications-center"
                    className="rounded-2xl border border-amber-400/15 bg-[#0D1728] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Bell size={20} className="text-amber-300" />

                        <h2 className="text-xl font-black">
                          Notifications
                        </h2>
                      </div>

                      <span className="rounded-full bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                        {unreadNotificationCount} unread
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                      Live updates from your club activity.
                    </p>

                    {notifications.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-white/10 p-8 text-center">
                        <Bell
                          size={30}
                          className="mx-auto text-slate-500"
                        />

                        <p className="mt-3 text-sm text-slate-400">
                          No notifications yet.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-3">
                        {notifications.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-xl border p-4 ${
                              item.is_read
                                ? "border-white/5 bg-white/[0.02]"
                                : "border-cyan-400/15 bg-cyan-400/[0.04]"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                  item.is_read
                                    ? "bg-slate-600"
                                    : "bg-cyan-300"
                                }`}
                              />

                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-slate-200">
                                  {item.title}
                                </p>

                                <p className="mt-1 text-sm leading-6 text-slate-400">
                                  {item.message}
                                </p>

                                <p className="mt-2 text-[10px] text-slate-600">
                                  {new Date(
                                    item.created_at
                                  ).toLocaleString()}
                                </p>

                                {!item.is_read && (
                                  <button
                                    onClick={() =>
                                      markNotificationRead(item.id)
                                    }
                                    className="mt-3 text-xs font-bold text-cyan-300 hover:underline"
                                  >
                                    Mark as read
                                  </button>
                                )}

                                {item.type === "rejected" &&
                                  item.related_task_id && (
                                    <button
                                      onClick={() => {
                                        setActiveSection("my-tasks");
                                        setOpenSubmission(
                                          item.related_task_id
                                        );
                                      }}
                                      className="ml-4 mt-3 text-xs font-bold text-cyan-300 hover:underline"
                                    >
                                      Resubmit task
                                    </button>
                                  )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {unreadNotificationCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="mt-5 w-full rounded-lg border border-white/10 py-3 text-xs font-bold text-cyan-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/5"
                      >
                        Mark all as read
                      </button>
                    )}
                  </section>
                )}
              </div>
            </div>

            {/* FOOTER */}
            <footer className="mt-10 border-t border-white/5 py-5 text-center text-[10px] tracking-wide text-slate-600">
              TECHWIZ CLUB · MEMBER DASHBOARD
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}