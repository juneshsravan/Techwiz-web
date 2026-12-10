
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  History,
  Search,
  RefreshCw,
  ArrowLeft,
  PlusCircle,
  Pencil,
  Trash2,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "../services/supabase";
import "./AdminActivityLogs.css";

const moduleNames = {
  profiles: "Members",
  domains: "Domains",
  events: "Events",
  announcements: "Announcements",
  projects: "Projects",
  event_registrations: "Registrations",
  certificates: "Certificates",
  club_resources: "Club Resources",
};

export default function AdminActivityLogs() {
  const navigate = useNavigate();

  const [logs, setLogs] = useState([]);
  const [adminNames, setAdminNames] = useState({});
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchLogs() {
    setLoading(true);
    setError("");

    try {
      const { data: isAdmin, error: accessError } =
        await supabase.rpc("is_admin");

      if (accessError) throw accessError;

      if (!isAdmin) {
        setLogs([]);
        navigate("/dashboard", { replace: true });
        return;
      }

      const { data, error } = await supabase
        .from("admin_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const activityLogs = data || [];

setLogs(activityLogs);

const adminIds = [
  ...new Set(
    activityLogs
      .map((log) => log.admin_id)
      .filter(Boolean)
  ),
];

if (adminIds.length > 0) {
  const { data: admins, error: namesError } =
    await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", adminIds);

  if (namesError) {
    console.error(namesError);
    setAdminNames({});
  } else {
    const names = {};

    (admins || []).forEach((admin) => {
      names[admin.id] = admin.full_name;
    });

    setAdminNames(names);
  }
} else {
  setAdminNames({});
}
    } catch (err) {
      setError(err.message || "Unable to load activity logs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const moduleName =
      moduleNames[log.module] || log.module;

    const searchableText = [
      adminNames[log.admin_id],
      log.action,
      moduleName,
      log.description,
      log.admin_id,
      log.target_id,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(
      search.toLowerCase().trim()
    );

    const matchesModule =
      moduleFilter === "all" ||
      log.module === moduleFilter;

    const matchesAction =
      actionFilter === "all" ||
      log.action === actionFilter;

    return (
      matchesSearch &&
      matchesModule &&
      matchesAction
    );
  });

  function getActionIcon(action) {
    if (action === "Created") {
      return <PlusCircle size={20} />;
    }

    if (action === "Deleted") {
      return <Trash2 size={20} />;
    }

    return <Pencil size={20} />;
  }

  return (
    <div className="activity-page">
      <div className="activity-container">

        <button
          className="activity-back"
          onClick={() => navigate("/admin")}
        >
          <ArrowLeft size={18} />
          Back to Admin Dashboard
        </button>

        <header className="activity-header">
          <div>
            <div className="activity-eyebrow">
              <ShieldCheck size={16} />
              ADMINISTRATION
            </div>

            <h1>
              <History size={34} />
              Activity Logs
            </h1>

            <p>
              Monitor administrative actions and
              changes across TechWiz.
            </p>
          </div>

          <button
            className="activity-refresh"
            onClick={fetchLogs}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={
                loading ? "activity-spin" : ""
              }
            />
            Refresh
          </button>
        </header>

        <div className="activity-stats">
          {[
            {
              label: "Loaded Activities",
              value: logs.length,
              color: "purple",
            },
            {
              label: "Created",
              value: logs.filter(
                (l) => l.action === "Created"
              ).length,
              color: "green",
            },
            {
              label: "Updated",
              value: logs.filter(
                (l) => l.action === "Updated"
              ).length,
              color: "blue",
            },
            {
              label: "Deleted",
              value: logs.filter(
                (l) => l.action === "Deleted"
              ).length,
              color: "red",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`activity-stat ${stat.color}`}
            >
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </div>

        <div className="activity-panel">
          <div className="activity-filters">

            <div className="activity-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search activities..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />
            </div>

            <select
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) =>
                setModuleFilter(e.target.value)
              }
            >
              <option value="all">All Modules</option>

              {Object.entries(moduleNames).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>

            <select
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) =>
                setActionFilter(e.target.value)
              }
            >
              <option value="all">All Actions</option>
              <option value="Created">Created</option>
              <option value="Updated">Updated</option>
              <option value="Deleted">Deleted</option>
            </select>
          </div>

          <div className="activity-results">
            Showing {filteredLogs.length} of {logs.length}
            {" "}loaded activities
          </div>

          {loading ? (
            <div className="activity-empty">
              Loading activity logs...
            </div>
          ) : error ? (
            <div className="activity-error">
              {error}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="activity-empty">
              <History size={44} />
              <h3>No activities found</h3>
              <p>
                Administrative actions will appear here.
              </p>
            </div>
          ) : (
            <div className="activity-list">
              {filteredLogs.map((log) => (
                <div
                  className="activity-row"
                  key={log.id}
                >
                  <div
                    className={
                      `activity-icon ${log.action.toLowerCase()}`
                    }
                  >
                    {getActionIcon(log.action)}
                  </div>

                  <div className="activity-info">
                    <h3>
                      {moduleNames[log.module] ||
                        log.module}
                    </h3>

                    <p>{log.description}</p>

                     <small>
                      Performed by: {
                        adminNames[log.admin_id] ||
                       log.admin_id ||
                       "Unknown Administrator"
                       }
                     </small>
                  </div>

                  <div className="activity-meta">
                    <span
                      className={
                        `activity-badge ${log.action.toLowerCase()}`
                      }
                    >
                      {log.action}
                    </span>

                    <time dateTime={log.created_at}>
                      {new Date(
                        log.created_at
                      ).toLocaleString("en-IN")}
                    </time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="activity-footer">
          <ShieldCheck size={15} />
          Secure, automatically generated activity records.
        </footer>
      </div>
    </div>
  );
}
