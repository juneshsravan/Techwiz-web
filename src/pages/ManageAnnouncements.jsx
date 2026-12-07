
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

const emptyForm = {
  title: "",
  message: "",
  category: "general",
  is_published: true,
};

function ManageAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [role, setRole] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getSession();

    if (authError || !authData.session) {
      setError("Please log in to manage announcements.");
      setLoading(false);
      return;
    }

    const { data: userRole, error: roleError } =
      await supabase.rpc("get_my_role");

    if (roleError) {
      setError(roleError.message);
      setLoading(false);
      return;
    }

    setRole(userRole);

    if (userRole !== "admin" && userRole !== "coordinator") {
      setLoading(false);
      return;
    }

    await fetchAnnouncements();
  };

  const fetchAnnouncements = async () => {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setAnnouncements(data || []);
    }

    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setError("Your login session has expired. Please log in again.");
      setSaving(false);
      return;
    }

    const announcementData = {
      title: form.title.trim(),
      message: form.message.trim(),
      category: form.category,
      is_published: form.is_published,
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("announcements")
        .update(announcementData)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from("announcements")
        .insert({
          ...announcementData,
          created_by: authData.user.id,
        });
    }

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Announcement updated successfully!"
          : "Announcement created successfully!"
      );

      setForm(emptyForm);
      setEditingId(null);
      await fetchAnnouncements();
    }

    setSaving(false);
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setForm({
      title: item.title || "",
      message: item.message || "",
      category: item.category || "general",
      is_published: item.is_published ?? true,
    });

    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this announcement?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      setSuccess("Announcement deleted successfully!");

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await fetchAnnouncements();
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading announcements...</p>;
  }

  if (error && !role) {
    return (
      <div style={{ padding: "30px" }}>
        <h1>Manage Announcements</h1>
        <p style={{ color: "red" }}>{error}</p>
      </div>
    );
  }

  if (role !== "admin" && role !== "coordinator") {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h1>Access Restricted</h1>
        <p>Only admins and selected coordinators can manage announcements.</p>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "1100px",
        margin: "auto",
        padding: "40px 20px",
        color: "#222",
      }}
    >
      <h1>Manage TechWiz Announcements</h1>
      <p>Create, edit and publish club announcements.</p>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gap: "15px",
          padding: "25px",
          marginTop: "25px",
          border: "1px solid #ddd",
          borderRadius: "12px",
          background: "#f8fafc",
        }}
      >
        <h2>{editingId ? "Edit Announcement" : "Create Announcement"}</h2>

        <label>
          Announcement Title
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            maxLength={150}
            placeholder="Enter announcement title"
          />
        </label>

        <label>
          Message
          <textarea
            name="message"
            value={form.message}
            onChange={handleChange}
            required
            rows={5}
            placeholder="Write your announcement"
          />
        </label>

        <label>
          Category
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            <option value="general">General</option>
            <option value="event">Event</option>
            <option value="workshop">Workshop</option>
            <option value="important">Important</option>
          </select>
        </label>

        <label style={{ display: "flex", gap: "10px" }}>
          <input
            type="checkbox"
            name="is_published"
            checked={form.is_published}
            onChange={handleChange}
          />
          Publish announcement immediately
        </label>

        <div style={{ display: "flex", gap: "10px" }}>
          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update Announcement"
                : "Create Announcement"}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <h2 style={{ marginTop: "40px" }}>Existing Announcements</h2>

      {announcements.length === 0 && <p>No announcements found.</p>}

      <div style={{ display: "grid", gap: "15px" }}>
        {announcements.map((item) => (
          <div
            key={item.id}
            style={{
              padding: "20px",
              border: "1px solid #ddd",
              borderRadius: "10px",
            }}
          >
            <p><strong>Category:</strong> {item.category}</p>
            <h3>{item.title}</h3>
            <p>{item.message}</p>
            <p>
              <strong>Publication:</strong>{" "}
              {item.is_published ? "Published" : "Draft"}
            </p>

            <button onClick={() => handleEdit(item)}>
              Edit
            </button>

            <button
              onClick={() => handleDelete(item.id)}
              style={{ marginLeft: "10px" }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ManageAnnouncements;
