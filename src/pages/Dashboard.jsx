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
  CalendarDays,
  Send,
  RefreshCw,
  Bell,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  X,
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

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [submissionForms, setSubmissionForms] = useState({});
  const [openSubmission, setOpenSubmission] = useState(null);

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
        .select("id, type, title, message, related_task_id, is_read, created_at")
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
      console.error("Notifications loading error:", notificationsResult.error);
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
      setError("Unable to update this notification. Please try again.");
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
      setError("Unable to mark notifications as read. Please try again.");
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

      // Each member uploads only to their own UUID folder.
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
        // Clean up the uploaded object if saving the URL fails.
        const { error: cleanupError } = await supabase.storage
          .from("avatars")
          .remove([filePath]);

        if (cleanupError) {
          console.error("Photo cleanup error:", cleanupError);
        }

        throw profileError;
      }

      // Update the profile photo immediately.
      setProfile((current) => ({
        ...current,
        avatar_url: avatarUrl,
      }));

      // Update the leaderboard photo immediately too.
      setLeaderboard((current) =>
        current.map((member) =>
          member.id === profile.id
            ? { ...member, avatar_url: avatarUrl }
            : member
        )
      );

      setSuccess("Your profile photo has been updated successfully!");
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
        setError("Please enter a valid HTTP or HTTPS project link.");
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

  const statusStyle = {
    pending: "bg-yellow-400/10 text-yellow-300",
    submitted: "bg-blue-400/10 text-blue-300",
    approved: "bg-green-400/10 text-green-300",
    rejected: "bg-red-400/10 text-red-300",
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] text-cyan-400">
        Loading TechWiz dashboard...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#050711] p-6 text-white">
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
    <div className="min-h-screen bg-[#050711] px-5 py-6 text-white md:px-10">

      {/* HEADER */}
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-white/10 py-5">
        <h1 className="text-2xl font-black">
          TECH<span className="text-cyan-400">WIZ</span>.
        </h1>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setNotificationOpen((open) => !open)}
              aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ""}`}
              className="relative rounded-lg border border-white/10 p-2.5 text-gray-300 transition hover:border-cyan-400 hover:text-cyan-400"
            >
              <Bell size={19} />

              {unreadNotificationCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                  {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                </span>
              )}
            </button>

            {notificationOpen && (
              <div className="absolute right-0 z-50 mt-3 w-[min(90vw,360px)] rounded-xl border border-white/10 bg-[#0D1323] p-4 shadow-2xl">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-white">Notifications</p>

                  <button
                    onClick={markAllNotificationsRead}
                    disabled={unreadNotificationCount === 0}
                    className="text-xs font-semibold text-cyan-300 hover:underline disabled:opacity-40"
                  >
                    Mark all read
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-400">
                    No notifications yet.
                  </p>
                ) : (
                  <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                    {notifications.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => markNotificationRead(item.id)}
                        className={`block w-full rounded-lg border p-3 text-left ${
                          item.is_read
                            ? "border-white/5 bg-white/[0.02]"
                            : "border-cyan-400/20 bg-cyan-400/[0.06]"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-gray-100">
                            {item.title}
                          </span>

                          {!item.is_read && (
                            <span className="h-2 w-2 rounded-full bg-cyan-400" />
                          )}
                        </span>

                        <span className="mt-1 block text-xs text-gray-400">
                          {item.message}
                        </span>

                        <span className="mt-2 block text-[11px] text-gray-500">
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => {
                    setNotificationOpen(false);
                    document
                      .getElementById("notifications-center")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="mt-3 w-full rounded-lg border border-white/10 py-2 text-xs font-bold text-cyan-300 hover:border-cyan-400/40"
                >
                  View all notifications
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-gray-300 transition hover:border-cyan-400 hover:text-cyan-400"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl py-12">

        {/* WELCOME */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-widest text-cyan-400">
              STUDENT DASHBOARD
            </p>

            <h2 className="mt-4 text-3xl font-black md:text-4xl">
              Welcome, {profile.full_name || "TechWiz Member"}!
            </h2>

            <p className="mt-3 text-gray-400">
              Your TechWiz journey starts here.
            </p>
          </div>

          <button
            onClick={refreshDashboard}
            disabled={taskLoading}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-gray-300 transition hover:border-cyan-400 hover:text-cyan-400"
          >
            <RefreshCw
              size={17}
              className={taskLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-red-300">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <p className="text-sm">{error}</p>

            <button
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* SUCCESS MESSAGE */}
        {success && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-green-400/30 bg-green-400/10 p-4 text-green-300">
            <CheckCircle size={20} className="mt-0.5 shrink-0" />

            <p className="text-sm">{success}</p>

            <button
              onClick={() => setSuccess("")}
              className="ml-auto"
              aria-label="Dismiss message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-5">
            <ClipboardList className="text-cyan-400" size={27} />

            <p className="mt-4 text-sm text-gray-400">
              Total Tasks
            </p>

            <h3 className="mt-1 text-3xl font-black">
              {tasks.length}
            </h3>
          </div>

          <div className="rounded-2xl border border-yellow-400/20 bg-[#0D1323] p-5">
            <Clock className="text-yellow-400" size={27} />

            <p className="mt-4 text-sm text-gray-400">
              Pending Tasks
            </p>

            <h3 className="mt-1 text-3xl font-black">
              {pendingTasks}
            </h3>
          </div>

          <div className="rounded-2xl border border-blue-400/20 bg-[#0D1323] p-5">
            <CheckCircle className="text-blue-400" size={27} />

            <p className="mt-4 text-sm text-gray-400">
              Submitted Tasks
            </p>

            <h3 className="mt-1 text-3xl font-black">
              {submittedTasks}
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              {approvedTasks} approved
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-[#0D1323] p-5">
            <Trophy className="text-purple-400" size={27} />

            <p className="mt-4 text-sm text-gray-400">
              Points Earned
            </p>

            <h3 className="mt-1 text-3xl font-black">
              {totalPoints}
            </h3>
          </div>

        </div>

        {/* NOTIFICATIONS CENTER */}
        <section
          id="notifications-center"
          className="mt-8 rounded-2xl border border-yellow-400/20 bg-[#0D1323] p-6 md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-2xl font-black">
                Notifications Center
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Live updates about task assignments, reviews, and points.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-yellow-400/10 px-4 py-2 text-sm font-bold text-yellow-300">
                {unreadNotificationCount} Unread
              </span>

              <button
                onClick={markAllNotificationsRead}
                disabled={unreadNotificationCount === 0}
                className="text-sm font-semibold text-cyan-300 hover:underline disabled:opacity-40"
              >
                Mark all read
              </button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/20 p-8 text-center text-gray-400">
              You're all caught up! No notifications yet.
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {notifications.map((item) => {
                const styles = {
                  assigned: "border-yellow-400/20 bg-yellow-400/5",
                  submitted: "border-blue-400/20 bg-blue-400/5",
                  approved: "border-green-400/20 bg-green-400/5",
                  rejected: "border-red-400/20 bg-red-400/5",
                  points: "border-purple-400/20 bg-purple-400/5",
                };

                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 ${
                      styles[item.type] || "border-white/10 bg-[#080D1B]"
                    } ${item.is_read ? "opacity-70" : ""}`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          item.is_read ? "bg-gray-600" : "bg-cyan-400"
                        }`}
                      />

                      <div className="min-w-0">
                        <p className="font-bold text-gray-100">
                          {item.title}
                        </p>

                        <p className="mt-1 text-sm text-gray-300">
                          {item.message}
                        </p>

                        <p className="mt-2 text-xs text-gray-500">
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {item.type === "rejected" && item.related_task_id && (
                        <button
                          onClick={() => {
                            setOpenSubmission(item.related_task_id);
                            document
                              .getElementById(`task-${item.related_task_id}`)
                              ?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="text-xs font-bold text-cyan-300 hover:underline"
                        >
                          Resubmit task
                        </button>
                      )}

                      {!item.is_read && (
                        <button
                          onClick={() => markNotificationRead(item.id)}
                          className="text-xs font-semibold text-cyan-300 hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* PROFILE AND MEMBERSHIP */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">

          {/* MY PROFILE + PHOTO UPLOAD */}
          <div className="rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-7">

            <div className="flex flex-wrap items-center gap-5">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name || "Profile photo"}
                  className="h-24 w-24 rounded-full border-2 border-cyan-400 object-cover"
                />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-full border-2 border-cyan-400/40 bg-[#151E30] text-3xl font-bold text-cyan-400">
                  {(profile.full_name || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <h3 className="text-xl font-bold">
                  My Profile
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Your TechWiz profile photo
                </p>

                <label
                  className={`mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 font-bold text-black transition hover:bg-cyan-300 ${
                    uploadingPhoto ? "pointer-events-none opacity-50" : ""
                  }`}
                >
                  <Camera size={17} />

                  {uploadingPhoto
                    ? "Uploading..."
                    : profile.avatar_url
                    ? "Change Photo"
                    : "Upload Photo"}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadProfilePhoto}
                    disabled={uploadingPhoto}
                  />
                </label>

                <p className="mt-2 text-xs text-gray-500">
                  JPG, PNG or WebP · Maximum 1 MB
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">

              <p className="text-gray-400">
                Name: {profile.full_name || "Not provided"}
              </p>

              <p className="mt-2 break-all text-gray-400">
                Email: {profile.email}
              </p>

              <p className="mt-2 capitalize text-gray-400">
                Role: {profile.role}
              </p>

              <p className="mt-2 text-gray-400">
                Assigned domain{assignedDomains.length === 1 ? "" : "s"}:{" "}
                <span className="text-cyan-300">
                  {assignedDomains.length
                    ? assignedDomains.join(", ")
                    : "Not assigned yet"}
                </span>
              </p>

              <button
                onClick={() => navigate("/edit-profile")}
                className="mt-6 flex items-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 font-bold text-black transition hover:bg-cyan-300"
              >
                <Pencil size={18} />
                Edit My Profile
              </button>
            </div>
          </div>

          {/* MEMBERSHIP STATUS */}
          <div className="rounded-2xl border border-purple-400/20 bg-[#0D1323] p-7">
            {profile.membership_status === "approved" ? (
              <ShieldCheck className="text-green-400" size={35} />
            ) : (
              <Clock className="text-yellow-400" size={35} />
            )}

            <h3 className="mt-5 text-xl font-bold">
              Membership Status
            </h3>

            <p className="mt-3 capitalize text-cyan-300">
              {profile.membership_status}
            </p>

            <p className="mt-3 text-sm leading-6 text-gray-400">
              {profile.membership_status === "pending"
                ? "Your membership application is waiting for admin approval."
                : profile.membership_status === "approved"
                ? "Welcome! Your TechWiz membership is approved."
                : "Your membership was not approved. Please contact the club administrators."}
            </p>
          </div>
        </div>

        {/* MY TASKS */}
        <section className="mt-10 rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-6 md:p-8">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <ClipboardList
                  size={27}
                  className="text-cyan-400"
                />

                <h3 className="text-2xl font-black">
                  My Tasks
                </h3>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                Tasks assigned to you by your domain lead.
              </p>
            </div>

            <button
              onClick={refreshDashboard}
              className="text-sm text-cyan-400 hover:underline"
            >
              Refresh tasks
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="mt-7 rounded-xl border border-dashed border-white/20 p-10 text-center">
              <ClipboardList
                size={38}
                className="mx-auto text-gray-500"
              />

              <p className="mt-4 font-semibold text-gray-300">
                No tasks assigned yet.
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Your domain lead will assign tasks here.
              </p>
            </div>
          ) : (
            <div className="mt-7 space-y-5">
              {tasks.map((task) => {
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
                    className="rounded-xl border border-white/10 bg-[#080D1B] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">

                      <div className="min-w-0">
                        <h4 className="text-xl font-bold">
                          {task.title}
                        </h4>

                        <p className="mt-2 text-sm text-gray-400">
                          {task.description ||
                            "No additional description provided."}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-400">
                          <span>
                            Domain:{" "}
                            <span className="text-cyan-300">
                              {task.domains?.name || "TechWiz"}
                            </span>
                          </span>

                          <span className="flex items-center gap-1">
                            <CalendarDays size={15} />
                            Due: {task.due_date || "Not specified"}
                          </span>

                          <span className="flex items-center gap-1">
                            <Trophy size={15} />
                            {task.points} points
                          </span>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                          statusStyle[task.status] ||
                          "bg-gray-400/10 text-gray-300"
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>

                    {/* PREVIOUS SUBMISSION */}
                    {task.submission_note && (
                      <div className="mt-5 rounded-lg border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-sm font-bold text-gray-300">
                          Your submission
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-400">
                          {task.submission_note}
                        </p>

                        {task.submission_url && (
                          <a
                            href={task.submission_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 inline-flex items-center gap-2 text-sm text-cyan-300 hover:underline"
                          >
                            <ExternalLink size={15} />
                            View submitted project
                          </a>
                        )}
                      </div>
                    )}

                    {/* REJECTED MESSAGE */}
                    {task.status === "rejected" && (
                      <div className="mt-5 rounded-lg border border-red-400/20 bg-red-400/5 p-4">
                        <p className="font-bold text-red-300">
                          Changes requested
                        </p>

                        <p className="mt-1 text-sm text-gray-400">
                          Your lead has requested changes. Update your
                          submission and send it again.
                        </p>
                      </div>
                    )}

                    {/* SUBMISSION FORM */}
                    {canSubmit && (
                      <div className="mt-5">
                        <button
                          onClick={() =>
                            setOpenSubmission(
                              openSubmission === task.id ? null : task.id
                            )
                          }
                          className="flex items-center gap-2 rounded-lg border border-cyan-400/30 px-4 py-2 text-sm font-bold text-cyan-300 transition hover:bg-cyan-400/10"
                        >
                          <Pencil size={16} />

                          {task.status === "rejected"
                            ? "Update and Resubmit"
                            : "Submit Completed Work"}
                        </button>

                        {openSubmission === task.id && (
                          <div className="mt-5 space-y-4 rounded-xl border border-white/10 bg-[#0D1323] p-5">

                            <div>
                              <label
                                htmlFor={`note-${task.id}`}
                                className="mb-2 block text-sm font-semibold text-gray-300"
                              >
                                Describe your completed work
                              </label>

                              <textarea
                                id={`note-${task.id}`}
                                rows={4}
                                value={form.note}
                                onChange={(e) =>
                                  updateSubmissionForm(
                                    task.id,
                                    "note",
                                    e.target.value
                                  )
                                }
                                placeholder="Explain what you completed..."
                                className="w-full rounded-lg border border-white/10 bg-[#080D1B] p-3 text-white outline-none focus:border-cyan-400"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`url-${task.id}`}
                                className="mb-2 block text-sm font-semibold text-gray-300"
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
                                className="w-full rounded-lg border border-white/10 bg-[#080D1B] p-3 text-white outline-none focus:border-cyan-400"
                              />
                            </div>

                            <div className="flex flex-wrap gap-3">
                              <button
                                onClick={() => submitTask(task)}
                                disabled={submittingId === task.id}
                                className="flex items-center gap-2 rounded-lg bg-green-400 px-5 py-3 font-bold text-black transition hover:bg-green-300 disabled:opacity-50"
                              >
                                <Send size={16} />

                                {submittingId === task.id
                                  ? "Submitting..."
                                  : "Confirm Submission"}
                              </button>

                              <button
                                onClick={() => setOpenSubmission(null)}
                                className="rounded-lg border border-white/10 px-5 py-3 text-gray-300 hover:border-white/30"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {task.status === "submitted" && (
                      <p className="mt-5 text-sm text-blue-300">
                        Your work has been submitted and is waiting for review.
                      </p>
                    )}

                    {task.status === "approved" && (
                      <p className="mt-5 text-sm text-green-300">
                        Your task has been approved. Check your points below.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* POINTS HISTORY */}
        <section className="mt-8 rounded-2xl border border-purple-400/20 bg-[#0D1323] p-6 md:p-8">
          <div className="flex items-center gap-3">
            <Trophy size={27} className="text-purple-400" />

            <h3 className="text-2xl font-black">
              My Points
            </h3>
          </div>

          <p className="mt-2 text-sm text-gray-400">
            Your approved task points and achievements.
          </p>

          {points.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/20 p-8 text-center">
              <p className="text-gray-400">
                No points awarded yet. Complete your tasks to earn points!
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {points.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080D1B] p-4"
                >
                  <div>
                    <p className="font-semibold text-gray-200">
                      {item.reason}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <span className="font-bold text-green-400">
                    +{item.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ACTIVITY TIMELINE */}
        <section className="mt-8 rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-6 md:p-8">
          <div className="flex items-center gap-3">
            <Clock size={27} className="text-cyan-400" />

            <h3 className="text-2xl font-black">
              Recent Activity
            </h3>
          </div>

          <p className="mt-2 text-sm text-gray-400">
            Follow your progress and achievements in TechWiz.
          </p>

          {activityTimeline.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-white/20 p-8 text-center text-gray-400">
              Your activity will appear here.
            </div>
          ) : (
            <div className="mt-7 space-y-6">
              {activityTimeline.map((activity, index) => (
                <div key={activity.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`h-3 w-3 rounded-full ${activity.color}`}
                    />

                    {index !== activityTimeline.length - 1 && (
                      <span className="mt-2 min-h-10 w-px bg-white/10" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-gray-200">
                        {activity.title}
                      </p>

                      {activity.points !== undefined && (
                        <span className="font-bold text-green-400">
                          +{activity.points} pts
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm text-gray-400">
                      {activity.description}
                    </p>

                    <p className="mt-2 text-xs text-gray-500">
                      {new Date(activity.date).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* LEADERBOARD */}
        <section className="mt-8 rounded-2xl border border-yellow-400/20 bg-[#0D1323] p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Trophy size={27} className="text-yellow-400" />

              <h3 className="text-2xl font-black">
                Club Leaderboard
              </h3>
            </div>

            {myRank && (
              <span className="rounded-full bg-yellow-400/10 px-4 py-2 text-sm font-bold text-yellow-300">
                Your rank: #{myRank}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-gray-400">
            Rankings are based on points awarded for approved work.
          </p>

          {!leaderboardAvailable ? (
            <p className="mt-5 rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-4 text-sm text-yellow-200">
              Leaderboard data is currently restricted by database permissions.
              Ask the project administrator to enable the required read access.
            </p>
          ) : leaderboard.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-white/20 p-6 text-center text-gray-400">
              No approved members found yet.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {leaderboard.map((member, index) => (
                <div
                  key={member.id}
                  className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${
                    member.id === profile.id
                      ? "border-cyan-400/40 bg-cyan-400/5"
                      : "border-white/10 bg-[#080D1B]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="w-8 shrink-0 text-center font-black text-yellow-300">
                      #{index + 1}
                    </span>

                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={member.name}
                        className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
                      />
                    ) : (
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-[#151E30] text-sm font-bold text-cyan-300">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-200">
                        {member.name}
                        {member.id === profile.id ? " (You)" : ""}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 font-bold text-green-400">
                    {member.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}