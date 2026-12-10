
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import { jsPDF } from "jspdf";

import {
  ArrowLeft,
  Award,
  Search,
  Download,
  ShieldCheck,
  ShieldX,
  Plus,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react";

import "./AdminCertificates.css";

const emptyForm = {
  user_id: "",
  event_id: "",
  title: "",
  description: "",
  certificate_type: "participation",
};

export default function AdminCertificates() {
  const navigate = useNavigate();

  const [certificates, setCertificates] = useState([]);
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [adminId, setAdminId] = useState(null);
  const [authorized, setAuthorized] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        throw new Error("Please log in as an administrator.");
      }

      const { data: isAdmin, error: roleError } =
        await supabase.rpc("is_admin");

      if (roleError) throw roleError;

      if (!isAdmin) {
        throw new Error("Administrator access required.");
      }

      setAdminId(data.user.id);
      setAuthorized(true);

      const [memberResult, eventResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email")
          .eq("membership_status", "approved")
          .order("full_name"),

        supabase
          .from("events")
          .select("id, title, event_date")
          .order("event_date", { ascending: false }),
      ]);

      if (memberResult.error) throw memberResult.error;
      if (eventResult.error) throw eventResult.error;

      setMembers(memberResult.data || []);
      setEvents(eventResult.data || []);

      await fetchCertificates();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCertificates() {
    const { data, error } = await supabase
      .from("certificates")
      .select("*")
      .order("issued_at", { ascending: false });

    if (error) throw error;

    setCertificates(data || []);
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!authorized || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const member = members.find(
        (item) => item.id === form.user_id
      );

      if (!member) {
        throw new Error("Please select a valid member.");
      }

      if (!form.title.trim()) {
        throw new Error("Certificate title is required.");
      }

      const certificateData = {
        user_id: member.id,
        recipient_name: member.full_name || member.email,
        event_id: form.event_id || null,
        title: form.title.trim(),
        description: form.description.trim(),
        certificate_type: form.certificate_type,
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("certificates")
          .update(certificateData)
          .eq("id", editingId)
          .select("id")
          .single();
      } else {
        result = await supabase
          .from("certificates")
          .insert({
            ...certificateData,
            issued_by: adminId,
            status: "issued",
          })
          .select("id")
          .single();
      }

      if (result.error) throw result.error;

      setSuccess(
        editingId
          ? "Certificate updated successfully!"
          : "Certificate issued successfully!"
      );

      setForm(emptyForm);
      setEditingId(null);

      await fetchCertificates();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setEditingId(item.id);

    setForm({
      user_id: item.user_id,
      event_id: item.event_id || "",
      title: item.title,
      description: item.description || "",
      certificate_type: item.certificate_type,
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  async function changeStatus(item) {
    if (saving) return;

    const newStatus =
      item.status === "issued" ? "revoked" : "issued";

    const confirmed = window.confirm(
      newStatus === "revoked"
        ? "Are you sure you want to revoke this certificate?"
        : "Are you sure you want to restore this certificate?"
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("certificates")
        .update({ status: newStatus })
        .eq("id", item.id)
        .select("id")
        .single();

      if (error) throw error;

      setSuccess(
        newStatus === "revoked"
          ? "Certificate revoked successfully."
          : "Certificate restored successfully."
      );

      await fetchCertificates();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function downloadCertificate(item) {
    if (item.status !== "issued") return;

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const width = 297;
    const height = 210;
    const center = width / 2;

    // Dark background
    doc.setFillColor(8, 10, 24);
    doc.rect(0, 0, width, height, "F");

    // Decorative borders
    doc.setDrawColor(139, 92, 246);
    doc.setLineWidth(1.5);
    doc.rect(8, 8, 281, 194);

    doc.setDrawColor(34, 211, 238);
    doc.setLineWidth(0.4);
    doc.rect(12, 12, 273, 186);

    // Club branding
    doc.setFont("helvetica", "bold");
    doc.setFontSize(25);
    doc.setTextColor(192, 132, 252);
    doc.text("TECHWIZ CLUB", center, 30, {
      align: "center",
    });

    doc.setFontSize(12);
    doc.setTextColor(180, 185, 205);
    doc.text("SRM Ramapuram", center, 39, {
      align: "center",
    });

    // Certificate type
    doc.setFontSize(28);
    doc.setTextColor(255, 255, 255);

    doc.text(
      `CERTIFICATE OF ${item.certificate_type.toUpperCase()}`,
      center,
      59,
      { align: "center" }
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(180, 185, 205);

    doc.text("This certificate is presented to", center, 73, {
      align: "center",
    });

    // Recipient
    doc.setFont("helvetica", "bold");
    doc.setFontSize(28);
    doc.setTextColor(34, 211, 238);

    const nameLines = doc.splitTextToSize(
      item.recipient_name,
      240
    );

    doc.text(nameLines, center, 90, {
      align: "center",
    });

    // Certificate title
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);

    const titleLines = doc.splitTextToSize(item.title, 230);

    doc.text(titleLines, center, 113, {
      align: "center",
    });

    // Description
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(200, 200, 220);

    const description = doc.splitTextToSize(
      item.description || "In recognition of your contribution to TechWiz Club.",
      225
    );

    doc.text(description.slice(0, 4), center, 133, {
      align: "center",
    });

    // Date and issuer
    doc.setFontSize(11);

    doc.text(
      `Issued: ${new Date(item.issued_at).toLocaleDateString("en-IN")}`,
      28,
      174
    );

    doc.setDrawColor(192, 132, 252);
    doc.line(210, 169, 266, 169);

    doc.text("TechWiz Administration", 238, 176, {
      align: "center",
    });

    // Unique certificate code
    doc.setFontSize(9);
    doc.setTextColor(160, 160, 185);

    doc.text(
      `Certificate ID: ${item.certificate_code}`,
      center,
      190,
      { align: "center" }
    );

    doc.save(`${item.certificate_code}.pdf`);
  }

  const issuedCount = certificates.filter(
    (item) => item.status === "issued"
  ).length;

  const revokedCount = certificates.filter(
    (item) => item.status === "revoked"
  ).length;

  const filteredCertificates = certificates.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      item.recipient_name,
      item.title,
      item.certificate_code,
      item.certificate_type,
    ].some((value) =>
      (value || "").toLowerCase().includes(query)
    );

    const matchesFilter =
      filter === "all" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="ac-page">
        Loading certificate management...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="ac-page">
        <h1>Access Restricted</h1>
        <p>{error}</p>
        <button
          className="ac-button"
          onClick={() => navigate("/")}
        >
          Back to Website
        </button>
      </div>
    );
  }

  return (
    <div className="ac-page">
      <button
        className="ac-back"
        onClick={() => navigate("/admin")}
      >
        <ArrowLeft size={18} />
        Back to Admin Dashboard
      </button>

      <header className="ac-header">
        <div>
          <h1>
            Certificate <span>Management</span>
          </h1>
          <p>
            Issue and manage official TechWiz certificates.
          </p>
        </div>

        <button
          className="ac-button ac-secondary"
          onClick={initialize}
          disabled={saving}
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </header>

      <div className="ac-stats">
        <div className="ac-stat purple">
          <Award size={30} />
          <div>
            <p>Total Certificates</p>
            <h2>{certificates.length}</h2>
          </div>
        </div>

        <div className="ac-stat green">
          <ShieldCheck size={30} />
          <div>
            <p>Issued Certificates</p>
            <h2>{issuedCount}</h2>
          </div>
        </div>

        <div className="ac-stat red">
          <ShieldX size={30} />
          <div>
            <p>Revoked Certificates</p>
            <h2>{revokedCount}</h2>
          </div>
        </div>
      </div>

      {error && (
        <div className="ac-alert ac-error">{error}</div>
      )}

      {success && (
        <div className="ac-alert ac-success">{success}</div>
      )}

      <section className="ac-panel">
        <h2>
          <Award size={24} />
          {editingId
            ? "Edit Certificate"
            : "Issue New Certificate"}
        </h2>

        <form className="ac-form" onSubmit={handleSubmit}>
          <div className="ac-form-grid">
            <label>
              Select Member
              <select
                name="user_id"
                value={form.user_id}
                onChange={handleChange}
                required
              >
                <option value="">Choose a member</option>

                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name || member.email}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Select Event (Optional)
              <select
                name="event_id"
                value={form.event_id}
                onChange={handleChange}
              >
                <option value="">No specific event</option>

                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Certificate Title
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: AI Workshop 2026"
                maxLength={120}
                required
              />
            </label>

            <label>
              Certificate Type
              <select
                name="certificate_type"
                value={form.certificate_type}
                onChange={handleChange}
              >
                <option value="participation">
                  Participation
                </option>
                <option value="achievement">
                  Achievement
                </option>
                <option value="appreciation">
                  Appreciation
                </option>
                <option value="completion">
                  Completion
                </option>
              </select>
            </label>
          </div>

          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              maxLength={300}
              placeholder="Describe the achievement or participation..."
            />
          </label>

          <div className="ac-actions">
            <button
              className="ac-button"
              type="submit"
              disabled={saving}
            >
              <Plus size={18} />

              {saving
                ? "Saving..."
                : editingId
                ? "Update Certificate"
                : "Issue Certificate"}
            </button>

            {editingId && (
              <button
                className="ac-button ac-secondary"
                type="button"
                onClick={cancelEdit}
                disabled={saving}
              >
                <X size={18} />
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="ac-panel">
        <h2>
          <ShieldCheck size={24} />
          Certificate Records
        </h2>

        <div className="ac-toolbar">
          <div className="ac-search">
            <Search size={20} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search certificates..."
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Certificates</option>
            <option value="issued">Issued</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>

        {filteredCertificates.length === 0 ? (
          <div className="ac-empty">
            <Award size={48} />
            <h3>No certificates found</h3>
            <p>Issued certificates will appear here.</p>
          </div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Certificate</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Issued Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCertificates.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.recipient_name}</strong>
                      <small>{item.certificate_code}</small>
                    </td>

                    <td>{item.title}</td>

                    <td className="ac-type">
                      {item.certificate_type}
                    </td>

                    <td>
                      <span className={`ac-badge ${item.status}`}>
                        {item.status}
                      </span>
                    </td>

                    <td>
                      {new Date(item.issued_at).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>

                    <td>
                      <div className="ac-actions">
                        {item.status === "issued" && (
                          <button
                            className="ac-icon-button"
                            title="Download PDF"
                            aria-label="Download PDF"
                            onClick={() => downloadCertificate(item)}
                          >
                            <Download size={17} />
                          </button>
                        )}

                        <button
                          className="ac-icon-button"
                          title="Edit certificate"
                          aria-label="Edit certificate"
                          disabled={saving}
                          onClick={() => handleEdit(item)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className={`ac-icon-button ${
                            item.status === "issued"
                              ? "ac-danger"
                              : "ac-restore"
                          }`}
                          disabled={saving}
                          onClick={() => changeStatus(item)}
                        >
                          {item.status === "issued"
                            ? "Revoke"
                            : "Restore"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="ac-footer">
          Showing {filteredCertificates.length} of{" "}
          {certificates.length} certificates.
        </p>
      </section>
    </div>
  );
}
