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
  Mail,
  UserRound,
  ExternalLink,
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

  // Selected lead profile for the profile popup.
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    checkAccess();
  }, []);

  async function checkAccess() {
    setLoading(true);
    setError("");

    try {
      const { data, error: authError } =
        await supabase.auth.getUser();

      if (authError || !data?.user) {
        navigate("/login");
        return;
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError) throw adminError;

      if (!isAdmin) {
        setAuthorized(false);
        return;
      }

      setAuthorized(true);
      await fetchData();
    } catch (err) {
      setError(
        err.message || "Unable to verify administrator access."
      );
    } finally {
      setLoading(false);
    }
  }

  async function fetchData() {
    setError("");

    try {
      const results = await Promise.all([
        supabase
          .from("domains")
          .select("*")
          .order("name"),

        supabase
          .from("profiles")
          .select(
            "id, full_name, email, role, membership_status, avatar_url"
          ),

        supabase
          .from("member_details")
          .select("id, domains"),
      ]);

      const failed = results.find(
        (result) => result.error
      );

      if (failed) {
        throw failed.error;
      }

      setDomains(results[0].data || []);
      setMembers(results[1].data || []);
      setDetails(results[2].data || []);
    } catch (err) {
      setError(
        err.message || "Unable to load domain information."
      );
    }
  }

  // Members who selected this domain in their profile.
  function getDomainMembers(domainName) {
    const ids = details
      .filter(
        (item) =>
          Array.isArray(item.domains) &&
          item.domains.includes(domainName)
      )
      .map((item) => item.id);

    return members.filter(
      (member) =>
        ids.includes(member.id) &&
        member.membership_status === "approved"
    );
  }

  function getLead(id) {
    if (!id) return null;

    return (
      members.find((member) => member.id === id) || null
    );
  }

  // Approved users with the lead role.
  function getEligibleLeads() {
    return members.filter(
      (member) =>
        member.role === "lead" &&
        member.membership_status === "approved"
    );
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

      if (form.lead_id) {
        const lead = getLead(form.lead_id);

        if (
          !lead ||
          lead.role !== "lead" ||
          lead.membership_status !== "approved"
        ) {
          throw new Error(
            "Please select an approved user with the lead role."
          );
        }
      }

      const payload = {
        name,
        description: form.description.trim(),
        lead_id: form.lead_id || null,
        is_active: form.is_active,
      };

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

      if (result.error) {
        throw result.error;
      }

      setSuccess(
        editingId
          ? "Domain and lead assignment updated successfully!"
          : "Domain created successfully!"
      );

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await fetchData();
    } catch (err) {
      setError(
        err.message || "Unable to save domain."
      );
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

    try {
      const { error } = await supabase
        .from("domains")
        .update({
          is_active: !domain.is_active,
        })
        .eq("id", domain.id);

      if (error) throw error;

      setSuccess("Domain status updated successfully!");
      await fetchData();
    } catch (err) {
      setError(
        err.message || "Unable to update domain status."
      );
    }
  }

  const eligibleLeads = getEligibleLeads();

  const filteredDomains = domains.filter((domain) =>
    `${domain.name} ${domain.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const domainsWithLeads = domains.filter((domain) => {
    const lead = getLead(domain.lead_id);

    return (
      lead?.role === "lead" &&
      lead?.membership_status === "approved"
    );
  }).length;

  // Initials used when a lead has no uploaded photo.
  function getInitials(name, email) {
    const value = name || email || "Lead";

    return value
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }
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
        <p>
          {error || "Only administrators can manage domains."}
        </p>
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
            <p>
              Organize club domains, members and team leads.
            </p>
          </div>

          <button
            className="md-primary"
            onClick={openCreate}
          >
            <Plus size={19} />
            Create Domain
          </button>
        </header>

        {/* DOMAIN STATISTICS */}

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
            <strong>{domainsWithLeads}</strong>
          </div>

        </div>

        {error && (
          <div className="md-error">
            {error}
          </div>
        )}

        {success && (
          <div className="md-success">
            {success}
          </div>
        )}

        {/* CREATE / EDIT DOMAIN FORM */}

        {showForm && (
          <form
            className="md-form"
            onSubmit={handleSubmit}
          >
            <div className="md-form-header">
              <h2>
                {editingId ? "Edit Domain" : "Create Domain"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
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
                setForm({
                  ...form,
                  name: e.target.value,
                })
              }
              placeholder="Example: Web Development"
              required
            />

            <label>Description</label>

            <textarea
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  description: e.target.value,
                })
              }
              placeholder="Describe this domain..."
            />

            <label>Assign Domain Lead</label>

            <select
              value={form.lead_id}
              onChange={(e) =>
                setForm({
                  ...form,
                  lead_id: e.target.value,
                })
              }
            >
              <option value="">
                No lead assigned
              </option>

              {eligibleLeads.map((member) => (
                <option
                  key={member.id}
                  value={member.id}
                >
                  {member.full_name || member.email}
                  {" — "}
                  {member.email}
                </option>
              ))}
            </select>

            <small>
              Showing all approved users with the lead role.
              Domain membership preferences are not required
              for lead assignment.
            </small>

            {eligibleLeads.length === 0 && (
              <small>
                No approved leads found. First assign the lead
                role to an approved member in Admin Members.
              </small>
            )}

            <label className="md-checkbox">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({
                    ...form,
                    is_active: e.target.checked,
                  })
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
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                disabled={saving}
              >
                Cancel
              </button>

            </div>
          </form>
        )}

        {/* SEARCH AND REFRESH */}

        <div className="md-toolbar">

          <div className="md-search">
            <Search size={20} />

            <input
              placeholder="Search domains..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          <button
            onClick={fetchData}
            aria-label="Refresh domains"
          >
            <RefreshCw size={19} />
          </button>

        </div>

        {/* DOMAIN CARDS */}

        <div className="md-grid">

          {filteredDomains.map((domain) => {
            const lead = getLead(domain.lead_id);

            const validLead =
              lead &&
              lead.role === "lead" &&
              lead.membership_status === "approved";

            const domainMembers =
              getDomainMembers(domain.name);

            return (
              <article
                className="md-card"
                key={domain.id}
              >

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
                  {domain.description ||
                    "No description added yet."}
                </p>

                <div className="md-info">
                  <Users size={18} />
                  {domainMembers.length} Approved Members
                </div>

                {/* DOMAIN LEAD PROFILE */}

                <div className="md-lead-profile">

                  <div className="md-lead-heading">
                    <ShieldCheck size={17} />
                    <span>DOMAIN LEAD</span>
                  </div>

                  {validLead ? (
                    <button
                      type="button"
                      className="md-lead-card"
                      onClick={() => setSelectedLead({
                        ...lead,
                        domainName: domain.name,
                      })}
                      title="View lead profile"
                    >

                      <div className="md-lead-avatar">

                        {lead.avatar_url ? (
                          <img
                            src={lead.avatar_url}
                            alt={
                              lead.full_name || "Domain Lead"
                            }
                          />
                        ) : (
                          <span>
                            {getInitials(
                              lead.full_name,
                              lead.email
                            )}
                          </span>
                        )}

                      </div>

                      <div className="md-lead-details">

                        <strong>
                          {lead.full_name || "Unnamed Lead"}
                        </strong>

                        <span className="md-lead-email">
                          <Mail size={13} />
                          {lead.email || "Email unavailable"}
                        </span>

                        <span className="md-lead-role">
                          Domain Lead
                        </span>

                      </div>

                      <ExternalLink
                        size={16}
                        className="md-lead-open"
                      />

                    </button>
                  ) : (
                    <div className="md-no-lead">
                      <UserRound size={22} />
                      <span>No lead assigned</span>
                    </div>
                  )}

                </div>
                                {/* VIEW MEMBERS */}

                <details className="md-members">
                  <summary>View Members</summary>

                  {domainMembers.length === 0 ? (
                    <p>No approved members yet.</p>
                  ) : (
                    domainMembers.map((member) => (
                      <div
                        className="md-member"
                        key={member.id}
                      >
                        <span>
                          {member.full_name || member.email}
                        </span>
                        <small>{member.role}</small>
                      </div>
                    ))
                  )}
                </details>

                {/* DOMAIN ACTIONS */}

                <div className="md-actions">

                  <button
                    onClick={() => openEdit(domain)}
                  >
                    <Pencil size={16} />
                    Edit Domain
                  </button>

                  <button
                    className="md-toggle"
                    onClick={() => toggleDomain(domain)}
                  >
                    {domain.is_active
                      ? "Deactivate"
                      : "Activate"}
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

      {/* LEAD PROFILE POPUP */}

      {selectedLead && (
        <div
          className="md-profile-overlay"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="md-profile-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              type="button"
              className="md-profile-close"
              onClick={() => setSelectedLead(null)}
              aria-label="Close profile"
            >
              <X size={20} />
            </button>

            <div className="md-profile-avatar">

              {selectedLead.avatar_url ? (
                <img
                  src={selectedLead.avatar_url}
                  alt={
                    selectedLead.full_name || "Domain Lead"
                  }
                />
              ) : (
                <span>
                  {getInitials(
                    selectedLead.full_name,
                    selectedLead.email
                  )}
                </span>
              )}

            </div>

            <span className="md-profile-badge">
              <ShieldCheck size={14} />
              DOMAIN LEAD
            </span>

            <h2>
              {selectedLead.full_name || "Unnamed Lead"}
            </h2>

            <p className="md-profile-subtitle">
              TechWiz Club Domain Lead
            </p>

            <div className="md-profile-information">

              <div>
                <Mail size={18} />
                <section>
                  <small>Email Address</small>
                  <strong>
                    {selectedLead.email || "Not available"}
                  </strong>
                </section>
              </div>

              <div>
                <Layers size={18} />
                <section>
                  <small>Assigned Domain</small>
                  <strong>
                    {selectedLead.domainName}
                  </strong>
                </section>
              </div>

              <div>
                <ShieldCheck size={18} />
                <section>
                  <small>Role</small>
                  <strong>Domain Lead</strong>
                </section>
              </div>

              <div>
                <CheckCircle size={18} />
                <section>
                  <small>Membership Status</small>
                  <strong>
                    {selectedLead.membership_status}
                  </strong>
                </section>
              </div>

            </div>

            <button
              type="button"
              className="md-profile-done"
              onClick={() => setSelectedLead(null)}
            >
              Close Profile
            </button>

          </div>
        </div>
      )}

    </div>
  );
}