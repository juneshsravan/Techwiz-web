
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

import {
  ArrowLeft,
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  X,
  FileText,
  CheckCircle,
  Layers,
} from "lucide-react";

import "./AdminResources.css";

const emptyForm = {
  title: "",
  description: "",
  domain: "",
  resource_type: "link",
  resource_url: "",
  is_published: false,
};

export default function AdminResources() {
  const navigate = useNavigate();

  const [resources, setResources] = useState([]);
  const [domains, setDomains] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
        navigate("/login");
        return;
      }

      const { data: isAdmin, error: roleError } =
        await supabase.rpc("is_admin");

      if (roleError) throw roleError;

      if (!isAdmin) {
        setAuthorized(false);
        return;
      }

      setAuthorized(true);

      await Promise.all([
        fetchResources(),
        fetchDomains(),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchResources() {
    const { data, error } = await supabase
      .from("club_resources")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setResources(data || []);
    }
  }

  async function fetchDomains() {
    const { data, error } = await supabase
      .from("domains")
      .select("name")
      .eq("is_active", true)
      .order("name");

    if (error) {
      setError(error.message);
    } else {
      setDomains(data || []);
    }
  }

  function handleChange(e) {
    const { name, value, checked, type } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function validUrl(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol);
    } catch {
      return false;
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!authorized || saving) return;

    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Resource title is required.");
      return;
    }

    if (!validUrl(form.resource_url.trim())) {
      setError("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    setSaving(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please log in again.");
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        domain: form.domain || null,
        resource_type: form.resource_type,
        resource_url: form.resource_url.trim(),
        is_published: form.is_published,
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("club_resources")
          .update(payload)
          .eq("id", editingId)
          .select("id")
          .single();
      } else {
        result = await supabase
          .from("club_resources")
          .insert({
            ...payload,
            created_by: authData.user.id,
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      setSuccess(
        editingId
          ? "Resource updated successfully!"
          : "Resource created successfully!"
      );

      resetForm();
      await fetchResources();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(resource) {
    setEditingId(resource.id);

    setForm({
      title: resource.title || "",
      description: resource.description || "",
      domain: resource.domain || "",
      resource_type: resource.resource_type || "link",
      resource_url: resource.resource_url || "",
      is_published: resource.is_published ?? false,
    });

    setShowForm(true);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function togglePublish(resource) {
    if (!authorized || saving) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { error } = await supabase
        .from("club_resources")
        .update({
          is_published: !resource.is_published,
        })
        .eq("id", resource.id)
        .select("id")
        .single();

      if (error) throw error;

      setSuccess(
        resource.is_published
          ? "Resource unpublished."
          : "Resource published successfully!"
      );

      await fetchResources();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(resource) {
    if (!authorized || saving) return;

    const confirmed = window.confirm(
      `Permanently delete "${resource.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { error } = await supabase
        .from("club_resources")
        .delete()
        .eq("id", resource.id)
        .select("id")
        .single();

      if (error) throw error;

      if (editingId === resource.id) {
        resetForm();
      }

      setSuccess("Resource deleted successfully!");
      await fetchResources();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredResources = resources.filter((resource) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      resource.title,
      resource.description,
      resource.domain,
      resource.resource_type,
    ].some((value) =>
      (value || "").toLowerCase().includes(query)
    );

    const matchesFilter =
      filter === "all" ||
      (filter === "published" && resource.is_published) ||
      (filter === "draft" && !resource.is_published);

    return matchesSearch && matchesFilter;
  });

  const publishedCount = resources.filter(
    (resource) => resource.is_published
  ).length;

  if (loading) {
    return (
      <div className="ar-page ar-centered">
        Loading club resources...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="ar-page ar-centered">
        <h1>Access Restricted</h1>
        <p>{error || "Administrator access is required."}</p>

        <button
          className="ar-primary"
          onClick={() => navigate("/")}
        >
          Back to Website
        </button>
      </div>
    );
  }

  return (
    <div className="ar-page">
      <div className="ar-container">

        <button
          className="ar-back"
          onClick={() => navigate("/admin")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <header className="ar-header">
          <div>
            <div className="ar-eyebrow">
              <BookOpen size={18} />
              RESOURCE MANAGEMENT
            </div>

            <h1>
              Club <span>Resources</span>
            </h1>

            <p>
              Manage learning materials, tutorials,
              documents and useful links for TechWiz.
            </p>
          </div>

          <div className="ar-actions">
            <button
              className="ar-secondary"
              onClick={fetchResources}
              disabled={saving}
            >
              <RefreshCw size={18} />
              Refresh
            </button>

            <button
              className="ar-primary"
              disabled={saving}
              onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
                setShowForm(true);
                setError("");
                setSuccess("");
              }}
            >
              <Plus size={19} />
              Add Resource
            </button>
          </div>
        </header>

        <div className="ar-stats">
          <div className="ar-stat purple">
            <div className="ar-stat-icon">
              <Layers />
            </div>
            <div>
              <p>Total Resources</p>
              <h2>{resources.length}</h2>
            </div>
          </div>

          <div className="ar-stat green">
            <div className="ar-stat-icon">
              <CheckCircle />
            </div>
            <div>
              <p>Published Resources</p>
              <h2>{publishedCount}</h2>
            </div>
          </div>

          <div className="ar-stat orange">
            <div className="ar-stat-icon">
              <FileText />
            </div>
            <div>
              <p>Draft Resources</p>
              <h2>{resources.length - publishedCount}</h2>
            </div>
          </div>
        </div>

        {error && (
          <div className="ar-message ar-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="ar-message ar-success" role="status">
            {success}
          </div>
        )}

        {showForm && (
          <section className="ar-panel ar-form-panel">
            <div className="ar-panel-header">
              <h2>
                {editingId ? "Edit Resource" : "Add New Resource"}
              </h2>

              <button
                className="ar-icon-button"
                onClick={resetForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <fieldset disabled={saving} className="ar-fieldset">
                <div className="ar-form-grid">

                  <label className="ar-full">
                    Resource Title
                    <input
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="e.g. React Complete Guide"
                      maxLength={150}
                      required
                    />
                  </label>

                  <label className="ar-full">
                    Description
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe this learning resource..."
                      rows={4}
                    />
                  </label>

                  <label>
                    Domain
                    <select
                      name="domain"
                      value={form.domain}
                      onChange={handleChange}
                    >
                      <option value="">General / All Domains</option>

                      {form.domain &&
                        !domains.some(
                          (domain) => domain.name === form.domain
                        ) && (
                          <option value={form.domain}>
                            {form.domain}
                          </option>
                        )}

                      {domains.map((domain) => (
                        <option
                          key={domain.name}
                          value={domain.name}
                        >
                          {domain.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Resource Type
                    <select
                      name="resource_type"
                      value={form.resource_type}
                      onChange={handleChange}
                    >
                      <option value="link">Website Link</option>
                      <option value="pdf">PDF</option>
                      <option value="video">Video</option>
                      <option value="github">GitHub</option>
                      <option value="tutorial">Tutorial</option>
                      <option value="document">Document</option>
                    </select>
                  </label>

                  <label className="ar-full">
                    Resource URL
                    <input
                      type="url"
                      name="resource_url"
                      value={form.resource_url}
                      onChange={handleChange}
                      placeholder="https://..."
                      required
                    />
                  </label>

                  <label className="ar-checkbox ar-full">
                    <input
                      type="checkbox"
                      name="is_published"
                      checked={form.is_published}
                      onChange={handleChange}
                    />
                    Publish resource immediately
                  </label>

                </div>

                <div className="ar-actions">
                  <button
                    type="submit"
                    className="ar-primary"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Resource"
                        : "Create Resource"}
                  </button>

                  <button
                    type="button"
                    className="ar-secondary"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
          </section>
        )}

        <section className="ar-panel">
          <div className="ar-panel-header">
            <h2>
              <BookOpen size={22} />
              All Resources
            </h2>
          </div>

          <div className="ar-toolbar">
            <div className="ar-search">
              <Search size={20} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources..."
                aria-label="Search resources"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter resources"
            >
              <option value="all">All Resources</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>

          {filteredResources.length === 0 ? (
            <div className="ar-empty">
              <BookOpen size={48} />
              <h3>No resources found</h3>
              <p>Add a resource or change your search filters.</p>
            </div>
          ) : (
            <div className="ar-resource-grid">
              {filteredResources.map((resource) => (
                <article
                  className="ar-resource-card"
                  key={resource.id}
                >
                  <div className="ar-resource-top">
                    <div className="ar-resource-icon">
                      <FileText size={25} />
                    </div>

                    <span
                      className={
                        resource.is_published
                          ? "ar-badge published"
                          : "ar-badge draft"
                      }
                    >
                      {resource.is_published
                        ? "Published"
                        : "Draft"}
                    </span>
                  </div>

                  <h3>{resource.title}</h3>

                  <p className="ar-description">
                    {resource.description || "No description provided."}
                  </p>

                  <div className="ar-tags">
                    <span>{resource.domain || "General"}</span>
                    <span>{resource.resource_type}</span>
                  </div>

                  <div className="ar-card-actions">
                    {validUrl(resource.resource_url) && (
                      <a
                        href={resource.resource_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ar-icon-button"
                        title="Open resource"
                        aria-label="Open resource"
                      >
                        <ExternalLink size={18} />
                      </a>
                    )}

                    <button
                      className="ar-icon-button"
                      onClick={() => handleEdit(resource)}
                      disabled={saving}
                      title="Edit resource"
                      aria-label="Edit resource"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      className="ar-icon-button"
                      onClick={() => togglePublish(resource)}
                      disabled={saving}
                      title={
                        resource.is_published
                          ? "Unpublish resource"
                          : "Publish resource"
                      }
                      aria-label={
                        resource.is_published
                          ? "Unpublish resource"
                          : "Publish resource"
                      }
                    >
                      {resource.is_published
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>

                    <button
                      className="ar-icon-button ar-delete"
                      onClick={() => handleDelete(resource)}
                      disabled={saving}
                      title="Delete resource"
                      aria-label="Delete resource"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="ar-footer">
            Showing {filteredResources.length} of{" "}
            {resources.length} resources
          </div>
        </section>

      </div>
    </div>
  );
}
