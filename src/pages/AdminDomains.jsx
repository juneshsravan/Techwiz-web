
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  ArrowLeft,
  Layers,
  Users,
  Plus,
  Pencil,
  Search,
  RefreshCw,
  ShieldCheck,
  CheckCircle,
  X,
} from "lucide-react";
import "./AdminDomains.css";

const emptyForm = {
  name: "",
  description: "",
  lead_id: "",
  is_active: true,
};

export default function AdminDomains() {
  const navigate = useNavigate();

  const [domains, setDomains] = useState([]);
  const [members, setMembers] = useState([]);
  const [details, setDetails] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        navigate("/login");
        return;
      }

      const { data: admin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError) throw adminError;

      if (!admin) {
        setAuthorized(false);
        return;
      }

      setAuthorized(true);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchData() {
    const results = await Promise.all([
      supabase.from("domains").select("*").order("name"),
      supabase
        .from("profiles")
        .select("id, full_name, email, role, membership_status"),
      supabase.from("member_details").select("id, domains"),
    ]);

    const failed = results.find((result) => result.error);

    if (failed) {
      setError(failed.error.message);
      return;
    }

    setDomains(results[0].data || []);
    setMembers(results[1].data || []);
    setDetails(results[2].data || []);
  }

  function getDomainMembers(name) {
    const ids = details
      .filter((item) => item.domains?.includes(name))
      .map((item) => item.id);

    return members.filter(
      (member) =>
        ids.includes(member.id) &&
        member.membership_status === "approved"
    );
  }

  function getLead(id) {
    return members.find((member) => member.id === id);
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEdit(domain) {
    setEditingId(domain.id);
    setForm({
      name: domain.name,
      description: domain.description || "",
      lead_id: domain.lead_id || "",
      is_active: domain.is_active,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!authorized || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const name = form.name.trim();

      if (!name) {
        throw new Error("Please enter a domain name.");
      }

      const payload = {
        name,
        description: form.description.trim(),
        lead_id: form.lead_id || null,
        is_active: form.is_active,
      };

      if (form.lead_id) {
        const lead = getDomainMembers(name).find(
          (member) =>
            member.id === form.lead_id &&
            member.role === "lead"
        );

        if (!lead) {
          throw new Error(
            "Select an approved lead belonging to this domain."
          );
        }
      }

      const result = editingId
        ? await supabase
            .from("domains")
            .update(payload)
            .eq("id", editingId)
            .select("id")
            .single()
        : await supabase
            .from("domains")
            .insert(payload)
            .select("id")
            .single();

      if (result.error) throw result.error;

      setSuccess(
        editingId
          ? "Domain updated successfully!"
          : "Domain created successfully!"
      );

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleDomain(domain) {
    setError("");
    setSuccess("");

    const confirmed = window.confirm(
      `${domain.is_active ? "Deactivate" : "Activate"} ${domain.name}?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("domains")
      .update({ is_active: !domain.is_active })
      .eq("id", domain.id)
      .select("id")
      .single();

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess("Domain status updated successfully!");
    await fetchData();
  }

  const eligibleLeads = getDomainMembers(form.name).filter(
    (member) => member.role === "lead"
  );

  const filteredDomains = domains.filter((domain) =>
    `${domain.name} ${domain.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="md-page">
        Loading domain management...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="md-page">
        <h1>Access Restricted</h1>
        <p>{error || "Only administrators can manage domains."}</p>
        <button onClick={() => navigate("/")}>
          Back to Website
        </button>
      </div>
    );
  }

  return (
    <div className="md-page">
      <div className="md-container">
        <button
          className="md-back"
          onClick={() => navigate("/admin")}
        >
          <ArrowLeft size={18} />
          Back to Admin Dashboard
        </button>

        <header className="md-header">
          <div>
            <h1>
              Manage <span>Domains</span>
            </h1>
            <p>Organize club domains, members and team leads.</p>
          </div>

          <button className="md-primary" onClick={openCreate}>
            <Plus size={19} />
            Create Domain
          </button>
        </header>

        <div className="md-stats">
          <div className="md-stat purple">
            <Layers />
            <p>Total Domains</p>
            <strong>{domains.length}</strong>
          </div>

          <div className="md-stat green">
            <CheckCircle />
            <p>Active Domains</p>
            <strong>
              {domains.filter((d) => d.is_active).length}
            </strong>
          </div>

          <div className="md-stat cyan">
            <ShieldCheck />
            <p>Domains With Leads</p>
            <strong>
              {domains.filter((d) => {
                const lead = getLead(d.lead_id);
                return (
                  lead?.role === "lead" &&
                  lead?.membership_status === "approved" &&
                  getDomainMembers(d.name).some(
                    (member) => member.id === lead.id
                  )
                );
              }).length}
            </strong>
          </div>
        </div>

        {error && <div className="md-error">{error}</div>}
        {success && <div className="md-success">{success}</div>}

        {showForm && (
          <form className="md-form" onSubmit={handleSubmit}>
            <div className="md-form-header">
              <h2>{editingId ? "Edit Domain" : "Create Domain"}</h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <label>Domain Name</label>
            <input
              value={form.name}
              disabled={Boolean(editingId)}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Example: Web Development"
              required
            />

            <label>Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Describe this domain..."
            />

            <label>Assign Domain Lead</label>
            <select
              value={form.lead_id}
              onChange={(e) =>
                setForm({ ...form, lead_id: e.target.value })
              }
            >
              <option value="">No lead assigned</option>

              {eligibleLeads.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name || member.email}
                </option>
              ))}
            </select>

            <small>
              Only approved leads belonging to this domain are eligible.
            </small>

            <label className="md-checkbox">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
              />
              Active Domain
            </label>

            <div className="md-actions">
              <button
                type="submit"
                className="md-primary"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Domain"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="md-toolbar">
          <div className="md-search">
            <Search size={20} />
            <input
              placeholder="Search domains..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button onClick={fetchData} aria-label="Refresh domains">
            <RefreshCw size={19} />
          </button>
        </div>

        <div className="md-grid">
          {filteredDomains.map((domain) => {
            const lead = getLead(domain.lead_id);
            const domainMembers = getDomainMembers(domain.name);

            return (
              <article className="md-card" key={domain.id}>
                <div className="md-card-top">
                  <div className="md-icon">
                    <Layers size={26} />
                  </div>

                  <span
                    className={
                      domain.is_active
                        ? "md-active"
                        : "md-inactive"
                    }
                  >
                    {domain.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h2>{domain.name}</h2>
                <p>
                  {domain.description || "No description added yet."}
                </p>

                <div className="md-info">
                  <Users size={18} />
                  {domainMembers.length} Approved Members
                </div>

                <div className="md-info">
                  <ShieldCheck size={18} />
                  {lead
                    ? `Lead: ${lead.full_name || lead.email}`
                    : "No lead assigned"}
                </div>

                <details className="md-members">
                  <summary>View Members</summary>

                  {domainMembers.length === 0 ? (
                    <p>No approved members yet.</p>
                  ) : (
                    domainMembers.map((member) => (
                      <div className="md-member" key={member.id}>
                        <span>{member.full_name || member.email}</span>
                        <small>{member.role}</small>
                      </div>
                    ))
                  )}
                </details>

                <div className="md-actions">
                  <button onClick={() => openEdit(domain)}>
                    <Pencil size={16} />
                    Edit Domain
                  </button>

                  <button
                    className="md-toggle"
                    onClick={() => toggleDomain(domain)}
                  >
                    {domain.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filteredDomains.length === 0 && (
          <div className="md-empty">
            No domains found.
          </div>
        )}
      </div>
    </div>
  );
}
