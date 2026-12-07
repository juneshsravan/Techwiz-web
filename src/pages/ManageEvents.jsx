
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

const emptyForm = {
  title: "",
  description: "",
  event_date: "",
  venue: "",
  registration_deadline: "",
  status: "upcoming",
};

function ManageEvents() {
  const [events, setEvents] = useState([]);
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
      setError("Please log in to access event management.");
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

    await fetchEvents();
  };

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setEvents(data || []);
    }

    setLoading(false);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const eventData = {
      title: form.title.trim(),
      description: form.description.trim(),
      event_date: new Date(form.event_date).toISOString(),
      venue: form.venue.trim(),
      registration_deadline: form.registration_deadline
        ? new Date(form.registration_deadline).toISOString()
        : null,
      status: form.status,
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("events")
        .update(eventData)
        .eq("id", editingId);
    } else {
      const { data: authData } = await supabase.auth.getUser();

      result = await supabase
        .from("events")
        .insert({
          ...eventData,
          created_by: authData.user.id,
        });
    }

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Event updated successfully!"
          : "Event created successfully!"
      );

      setForm(emptyForm);
      setEditingId(null);
      await fetchEvents();
    }

    setSaving(false);
  };

  const handleEdit = (event) => {
    setEditingId(event.id);

    setForm({
      title: event.title || "",
      description: event.description || "",
      event_date: event.event_date
        ? new Date(event.event_date).toISOString().slice(0, 16)
        : "",
      venue: event.venue || "",
      registration_deadline: event.registration_deadline
        ? new Date(event.registration_deadline)
            .toISOString()
            .slice(0, 16)
        : "",
      status: event.status || "upcoming",
    });

    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (eventId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", eventId);

    if (error) {
      setError(error.message);
    } else {
      setSuccess("Event deleted successfully!");
      if (editingId === eventId) {
        setEditingId(null);
        setForm(emptyForm);
      }
      await fetchEvents();
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading event management...</p>;
  }

  if (error && !role) {
    return (
      <div style={{ padding: "30px" }}>
        <h1>Event Management</h1>
        <p style={{ color: "red" }}>{error}</p>
      </div>
    );
  }

  if (role !== "admin" && role !== "coordinator") {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h1>Access Restricted</h1>
        <p>Only admins and selected coordinators can manage events.</p>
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
      <h1>Manage TechWiz Events</h1>
      <p>Create, update and manage club events.</p>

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
        <h2>{editingId ? "Edit Event" : "Create New Event"}</h2>

        <label>
          Event Title
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            maxLength={150}
            placeholder="Enter event title"
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Enter event description"
            rows={4}
          />
        </label>

        <label>
          Event Date and Time
          <input
            type="datetime-local"
            name="event_date"
            value={form.event_date}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Venue
          <input
            name="venue"
            value={form.venue}
            onChange={handleChange}
            placeholder="Enter venue"
          />
        </label>

        <label>
          Registration Deadline
          <input
            type="datetime-local"
            name="registration_deadline"
            value={form.registration_deadline}
            onChange={handleChange}
          />
        </label>

        <label>
          Event Status
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
          >
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>

        <div style={{ display: "flex", gap: "10px" }}>
          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update Event"
                : "Create Event"}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <h2 style={{ marginTop: "40px" }}>Existing Events</h2>

      {events.length === 0 && <p>No events found.</p>}

      <div style={{ display: "grid", gap: "15px" }}>
        {events.map((event) => (
          <div
            key={event.id}
            style={{
              padding: "20px",
              border: "1px solid #ddd",
              borderRadius: "10px",
            }}
          >
            <h3>{event.title}</h3>
            <p>{event.description}</p>
            <p>
              <strong>Date:</strong>{" "}
              {new Date(event.event_date).toLocaleString()}
            </p>
            <p>
              <strong>Venue:</strong> {event.venue || "Not specified"}
            </p>
            <p>
              <strong>Status:</strong> {event.status}
            </p>

            <button onClick={() => handleEdit(event)}>
              Edit
            </button>

            <button
              onClick={() => handleDelete(event.id)}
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

export default ManageEvents;
