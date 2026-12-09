
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Code2,
  ExternalLink,
  Users,
  X,
  FolderGit2,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { supabase } from "../services/supabase";

const domains = [
  "All",
  "Artificial Intelligence",
  "Web Development",
  "Cybersecurity",
  "Data Science",
  "UI/UX Design",
  "App Development",
  "Cloud Computing",
];

const emptyForm = {
  title: "",
  description: "",
  domain: "Web Development",
  technologies: "",
  team_members: "",
  github_url: "",
  demo_url: "",
};

function Projects() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setCurrentUser(user);
    await fetchProjects();
  }

  async function fetchProjects() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading projects:", error);
      setMessage("Unable to load projects. Please refresh and try again.");
    } else {
      setProjects(data || []);
    }

    setLoading(false);
  }

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const technologies = project.technologies || [];

      const matchesSearch =
        (project.title || "").toLowerCase().includes(search.toLowerCase()) ||
        (project.description || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        technologies.some((tech) =>
          tech.toLowerCase().includes(search.toLowerCase())
        );

      const matchesDomain =
        selectedDomain === "All" || project.domain === selectedDomain;

      return matchesSearch && matchesDomain;
    });
  }, [projects, search, selectedDomain]);

  function openAddForm() {
    if (!currentUser) {
      setMessage("Please log in to submit a project.");
      return;
    }

    setEditingProject(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(project) {
    setEditingProject(project);
    setForm({
      title: project.title || "",
      description: project.description || "",
      domain: project.domain || "Web Development",
      technologies: (project.technologies || []).join(", "),
      team_members: (project.team_members || []).join(", "),
      github_url: project.github_url || "",
      demo_url: project.demo_url || "",
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingProject(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!currentUser) {
      setMessage("Please log in before submitting a project.");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      setMessage("Please enter the project title and description.");
      return;
    }

    setSaving(true);
    setMessage("");

    const projectData = {
      title: form.title.trim(),
      description: form.description.trim(),
      domain: form.domain,
      technologies: form.technologies
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      team_members: form.team_members
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      github_url: form.github_url.trim() || null,
      demo_url: form.demo_url.trim() || null,
    };

    let result;

    if (editingProject) {
      result = await supabase
        .from("projects")
        .update(projectData)
        .eq("id", editingProject.id)
        .eq("created_by", currentUser.id);
    } else {
      result = await supabase.from("projects").insert({
        ...projectData,
        created_by: currentUser.id,
        status: "pending",
      });
    }

    if (result.error) {
      console.error("Project save error:", result.error);
      setMessage(result.error.message || "Unable to save project.");
      setSaving(false);
      return;
    }

    closeForm();
    await fetchProjects();
    setMessage(
      editingProject
        ? "Project updated successfully."
        : "Project submitted! It will appear publicly after admin approval."
    );
    setSaving(false);
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.title}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", project.id)
      .eq("created_by", currentUser.id);

    if (error) {
      console.error("Project delete error:", error);
      setMessage(error.message || "Unable to delete project.");
      return;
    }

    if (selectedProject?.id === project.id) {
      setSelectedProject(null);
    }

    await fetchProjects();
    setMessage("Project deleted successfully.");
  }

  function statusLabel(status) {
    if (status === "approved") return "Approved";
    if (status === "rejected") return "Rejected";
    return "Pending Approval";
  }

  return (
    <div className="min-h-screen bg-[#050711] px-5 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-300">
              <FolderGit2 size={16} />
              TECHWIZ COMMUNITY
            </div>

            <h1 className="text-4xl font-black sm:text-5xl">
              Projects <span className="neon-text">Showcase</span>
            </h1>

            <p className="mt-4 max-w-2xl leading-7 text-gray-400">
              Discover innovative ideas, explore student projects and get
              inspired by what the TechWiz community is building.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 font-bold text-black transition hover:bg-cyan-300"
          >
            <Plus size={19} />
            Submit Project
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-5 py-4 text-sm text-cyan-200">
            <p>{message}</p>
            <button
              onClick={() => setMessage("")}
              aria-label="Close message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* SEARCH */}
        <div className="mb-7 flex items-center gap-3 rounded-xl border border-white/10 bg-[#0D1323] px-5 py-4 focus-within:border-cyan-400">
          <Search className="text-cyan-400" size={21} />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects or technologies..."
            className="w-full bg-transparent text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* DOMAIN FILTERS */}
        <div className="mb-10">
          <p className="mb-4 text-sm font-bold tracking-widest text-gray-400">
            FILTER BY DOMAIN
          </p>

          <div className="flex flex-wrap gap-3">
            {domains.map((domain) => (
              <button
                key={domain}
                onClick={() => setSelectedDomain(domain)}
                className={`rounded-full border px-5 py-2.5 text-sm transition ${
                  selectedDomain === domain
                    ? "border-cyan-400 bg-cyan-400 text-black"
                    : "border-white/10 bg-[#0D1323] text-gray-300 hover:border-cyan-400"
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* PROJECT COUNT */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">Community Projects</h2>
          <span className="text-sm text-gray-400">
            {filteredProjects.length} projects
          </span>
        </div>

        {/* PROJECT LIST */}
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D1323] py-20 text-center text-gray-400">
            Loading projects...
          </div>
        ) : filteredProjects.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => {
              const isOwner = currentUser?.id === project.created_by;

              return (
                <div
                  key={project.id}
                  className="group flex flex-col rounded-2xl border border-white/10 bg-[#0D1323] p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-[0_0_30px_rgba(34,211,238,0.08)]"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-300">
                      <Code2 size={25} />
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        project.status === "approved"
                          ? "bg-green-400/10 text-green-300"
                          : project.status === "rejected"
                          ? "bg-red-400/10 text-red-300"
                          : "bg-purple-400/10 text-purple-300"
                      }`}
                    >
                      {statusLabel(project.status)}
                    </span>
                  </div>

                  <p className="mb-2 text-xs font-bold tracking-wider text-cyan-400">
                    {project.domain || "Community Project"}
                  </p>

                  <h3 className="text-xl font-bold transition group-hover:text-cyan-300">
                    {project.title}
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-7 text-gray-400">
                    {project.description}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {(project.technologies || []).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-purple-400/20 bg-purple-400/10 px-3 py-1.5 text-xs text-purple-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
                    <Users size={16} className="text-cyan-400" />
                    {(project.team_members || []).length} team member
                    {(project.team_members || []).length !== 1 ? "s" : ""}
                  </div>

                  <div className="mt-6 flex gap-3">
                    <button
                      onClick={() => setSelectedProject(project)}
                      className="flex-1 rounded-lg border border-cyan-400/40 py-3 text-sm font-bold text-cyan-300 transition hover:bg-cyan-400/10"
                    >
                      View Details
                    </button>

                    {project.github_url && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open GitHub for ${project.title}`}
                        className="flex items-center justify-center rounded-lg border border-white/10 px-4 text-gray-300 transition hover:border-cyan-400 hover:text-cyan-300"
                      >
                        <Code2 size={19} />
                      </a>
                    )}
                  </div>

                  {isOwner && (
                    <div className="mt-3 flex gap-3">
                      <button
                        onClick={() => openEditForm(project)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 py-2.5 text-sm text-gray-300 hover:border-cyan-400 hover:text-cyan-300"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(project)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-400/20 py-2.5 text-sm text-red-300 hover:bg-red-400/10"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#0D1323] py-20 text-center">
            <Search className="mx-auto text-gray-500" size={40} />
            <h3 className="mt-5 text-xl font-bold">No projects found</h3>
            <p className="mt-2 text-gray-400">
              Try another search or submit the first community project.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setSelectedDomain("All");
              }}
              className="mt-6 text-sm font-bold text-cyan-400"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* ADD / EDIT PROJECT MODAL */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={closeForm}
          >
            <form
              onSubmit={handleSubmit}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-7"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-cyan-400">
                    TECHWIZ COMMUNITY
                  </p>
                  <h2 className="mt-2 text-2xl font-black">
                    {editingProject ? "Edit Project" : "Submit a Project"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white"
                  aria-label="Close form"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Project Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                    placeholder="Enter project title"
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Description *
                  </label>
                  <textarea
                    required
                    rows="4"
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="Describe what your project does..."
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Domain
                  </label>
                  <select
                    value={form.domain}
                    onChange={(event) =>
                      setForm({ ...form, domain: event.target.value })
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  >
                    {domains.filter((item) => item !== "All").map((domain) => (
                      <option key={domain} value={domain}>
                        {domain}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Technologies (separate with commas)
                  </label>
                  <input
                    value={form.technologies}
                    onChange={(event) =>
                      setForm({ ...form, technologies: event.target.value })
                    }
                    placeholder="React, Python, Supabase"
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Team Members (names separated with commas)
                  </label>
                  <input
                    value={form.team_members}
                    onChange={(event) =>
                      setForm({ ...form, team_members: event.target.value })
                    }
                    placeholder="Member 1, Member 2"
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    GitHub URL
                  </label>
                  <input
                    type="url"
                    value={form.github_url}
                    onChange={(event) =>
                      setForm({ ...form, github_url: event.target.value })
                    }
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    value={form.demo_url}
                    onChange={(event) =>
                      setForm({ ...form, demo_url: event.target.value })
                    }
                    placeholder="https://..."
                    className="w-full rounded-lg border border-white/10 bg-[#050711] px-4 py-3 text-white outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-white/10 px-5 py-3 text-gray-300 hover:border-white/30"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-cyan-400 px-6 py-3 font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProject
                    ? "Save Changes"
                    : "Submit Project"}
                </button>
              </div>

              {!editingProject && (
                <p className="mt-4 text-xs text-gray-500">
                  Your project will be submitted for admin approval before it
                  becomes visible to everyone.
                </p>
              )}
            </form>
          </div>
        )}

        {/* PROJECT DETAILS MODAL */}
        {selectedProject && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setSelectedProject(null)}
          >
            <div
              className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-7 shadow-[0_0_50px_rgba(34,211,238,0.1)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-cyan-400">
                    {selectedProject.domain}
                  </p>
                  <h2 className="mt-2 text-2xl font-black">
                    {selectedProject.title}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedProject(null)}
                  className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white"
                  aria-label="Close project details"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="leading-8 text-gray-400">
                {selectedProject.description}
              </p>

              <div className="mt-7">
                <h3 className="mb-3 font-bold">Technologies Used</h3>
                <div className="flex flex-wrap gap-2">
                  {(selectedProject.technologies || []).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full bg-purple-400/10 px-3 py-2 text-sm text-purple-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-7">
                <h3 className="mb-3 flex items-center gap-2 font-bold">
                  <Users size={18} className="text-cyan-400" />
                  Team Members
                </h3>

                {(selectedProject.team_members || []).length > 0 ? (
                  selectedProject.team_members.map((member) => (
                    <p
                      key={member}
                      className="border-b border-white/5 py-3 text-gray-300"
                    >
                      {member}
                    </p>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">
                    No team members listed.
                  </p>
                )}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {selectedProject.github_url && (
                  <a
                    href={selectedProject.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 font-bold text-black transition hover:bg-cyan-300"
                  >
                    <Code2 size={18} />
                    GitHub
                    <ExternalLink size={15} />
                  </a>
                )}

                {selectedProject.demo_url && (
                  <a
                    href={selectedProject.demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-5 py-3 font-semibold text-white transition hover:border-cyan-400"
                  >
                    Live Demo
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Projects;
