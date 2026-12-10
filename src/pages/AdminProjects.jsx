
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  ArrowLeft,
  FolderKanban,
  Search,
  CheckCircle,
  Clock,
  XCircle,
  Trash2,
  Code2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Layers,
} from "lucide-react";
import "./AdminProjects.css";

export default function AdminProjects() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [owners, setOwners] = useState({});
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        throw new Error("Please log in first.");
      }

      const { data: isAdmin, error: roleError } =
        await supabase.rpc("is_admin");

      if (roleError) throw roleError;

      if (!isAdmin) {
        throw new Error("Only administrators can manage projects.");
      }

      setAuthorized(true);
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchProjects() {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setProjects(data || []);

    const ids = [
      ...new Set(
        (data || []).map((p) => p.created_by).filter(Boolean)
      ),
    ];

    if (ids.length > 0) {
      const { data: profiles, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", ids);

      if (profileError) {
        setError(profileError.message);
        return;
      }

      setOwners(
        Object.fromEntries(
          (profiles || []).map((p) => [p.id, p])
        )
      );
    } else {
      setOwners({});
    }
  }

  async function updateStatus(id, status) {
    if (!authorized || busy) return;

    setBusy(id);
    setError("");
    setSuccess("");

    try {
      const { data, error } = await supabase
        .from("projects")
        .update({ status })
        .eq("id", id)
        .select("id")
        .single();

      if (error || !data) {
        throw error || new Error("Project was not updated.");
      }

      setSuccess(`Project marked as ${status}.`);
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  async function deleteProject(project) {
    if (!authorized || busy) return;

    if (
      !window.confirm(
        `Permanently delete "${project.title}"? This cannot be undone.`
      )
    ) return;

    setBusy(project.id);
    setError("");
    setSuccess("");

    try {
      const { data, error } = await supabase
        .from("projects")
        .delete()
        .eq("id", project.id)
        .select("id")
        .single();

      if (error || !data) {
        throw error || new Error("Project was not deleted.");
      }

      setSuccess("Project deleted successfully.");
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  function safeUrl(value) {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol)
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  const domains = [
    ...new Set(projects.map((p) => p.domain).filter(Boolean)),
  ];

  const filteredProjects = projects.filter((project) => {
    const owner = owners[project.created_by];

    const text = [
      project.title,
      project.description,
      project.domain,
      owner?.full_name,
      owner?.email,
      ...(project.technologies || []),
    ].join(" ").toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (statusFilter === "all" ||
        project.status === statusFilter) &&
      (domainFilter === "all" ||
        project.domain === domainFilter)
    );
  });

  const stats = [
    {
      label: "Total Projects",
      value: projects.length,
      icon: FolderKanban,
      color: "purple",
    },
    {
      label: "Pending Review",
      value: projects.filter((p) => p.status === "pending").length,
      icon: Clock,
      color: "yellow",
    },
    {
      label: "Approved",
      value: projects.filter((p) => p.status === "approved").length,
      icon: CheckCircle,
      color: "green",
    },
    {
      label: "Rejected",
      value: projects.filter((p) => p.status === "rejected").length,
      icon: XCircle,
      color: "red",
    },
  ];

  if (loading) {
    return (
      <div className="ap-page">
        <p>Loading project management...</p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="ap-page">
        <ShieldCheck size={40} />
        <h1>Access Restricted</h1>
        <p>{error}</p>
        <button onClick={() => navigate("/")}>
          Back to Website
        </button>
      </div>
    );
  }

  return (
    <div className="ap-page">
      <button
        className="ap-back"
        onClick={() => navigate("/admin")}
      >
        <ArrowLeft size={18} />
        Back to Admin Dashboard
      </button>

      <header className="ap-header">
        <div>
          <span className="ap-eyebrow">
            <ShieldCheck size={16} /> ADMIN CONTROL CENTER
          </span>

          <h1>Project <span>Management</span></h1>
          <p>Review and manage TechWiz club projects.</p>
        </div>

        <button
          className="ap-refresh"
          disabled={!!busy}
          onClick={() => {
            setError("");
            fetchProjects();
          }}
        >
          <RefreshCw size={18} /> Refresh
        </button>
      </header>

      <div className="ap-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className={`ap-stat ${stat.color}`}
              key={stat.label}
            >
              <Icon size={26} />
              <div>
                <p>{stat.label}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {error && <div className="ap-error">{error}</div>}
      {success && <div className="ap-success">{success}</div>}

      <section className="ap-panel">
        <div className="ap-panel-title">
          <FolderKanban size={24} />
          <h2>Club Projects</h2>
        </div>

        <div className="ap-filters">
          <div className="ap-search">
            <Search size={19} />
            <input
              placeholder="Search projects, members, technologies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="all">All Domains</option>
            {domains.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </div>

        <div className="ap-grid">
          {filteredProjects.map((project) => {
            const owner = owners[project.created_by];
            const github = safeUrl(project.github_url);
            const demo = safeUrl(project.demo_url);

            return (
              <article className="ap-project" key={project.id}>
                <div className="ap-project-top">
                  <div className="ap-project-icon">
                    <FolderKanban size={25} />
                  </div>

                  <span className={`ap-status ${project.status}`}>
                    {project.status}
                  </span>
                </div>

                <h3>{project.title}</h3>
                <p className="ap-description">
                  {project.description}
                </p>

                <div className="ap-domain">
                  <Layers size={16} />
                  {project.domain || "No domain assigned"}
                </div>

                <div className="ap-technologies">
                  {(project.technologies || []).map((tech, i) => (
                    <span key={i}>{tech}</span>
                  ))}
                </div>

                <div className="ap-owner">
                  <small>Submitted by</small>
                  <strong>
                    {owner?.full_name || owner?.email || "Unknown member"}
                  </strong>
                  <small>{owner?.email}</small>
                </div>

                <div className="ap-team">
                  <small>Team Members</small>
                  <p>
                    {project.team_members?.join(", ") ||
                      "No team members listed"}
                  </p>
                </div>

                <div className="ap-links">
                  {github && (
                    <a href={github} target="_blank" rel="noopener noreferrer">
                      <Code2 size={16} /> GitHub
                    </a>
                  )}

                  {demo && (
                    <a href={demo} target="_blank" rel="noopener noreferrer">
                      <ExternalLink size={16} /> Live Demo
                    </a>
                  )}
                </div>

                <div className="ap-actions">
                  {project.status !== "approved" && (
                    <button
                      className="ap-approve"
                      disabled={!!busy}
                      onClick={() => updateStatus(project.id, "approved")}
                    >
                      <CheckCircle size={16} /> Approve
                    </button>
                  )}

                  {project.status !== "rejected" && (
                    <button
                      className="ap-reject"
                      disabled={!!busy}
                      onClick={() => updateStatus(project.id, "rejected")}
                    >
                      <XCircle size={16} /> Reject
                    </button>
                  )}

                  {project.status !== "pending" && (
                    <button
                      className="ap-pending"
                      disabled={!!busy}
                      onClick={() => updateStatus(project.id, "pending")}
                    >
                      <Clock size={16} /> Pending
                    </button>
                  )}

                  <button
                    className="ap-delete"
                    disabled={!!busy}
                    onClick={() => deleteProject(project)}
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filteredProjects.length === 0 && (
          <div className="ap-empty">
            <FolderKanban size={45} />
            <h3>No projects found</h3>
            <p>Submitted projects will appear here.</p>
          </div>
        )}

        <p className="ap-footer">
          Showing {filteredProjects.length} of {projects.length} projects.
        </p>
      </section>
    </div>
  );
}
