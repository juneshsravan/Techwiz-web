
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

function ManageRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getSession();

    if (authError || !authData.session) {
      setError("Please log in to view registrations.");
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

    await fetchRegistrations();
  };

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from("event_registrations")
      .select(`
        id,
        event_id,
        user_id,
        registered_at,
        status,
        events (
          title,
          event_date,
          venue
        )
      `)
      .order("registered_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setRegistrations(data || []);
    }

    setLoading(false);
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading registrations...</p>;
  }

  if (error && !role) {
    return (
      <div style={{ padding: "30px" }}>
        <h1>Manage Event Registrations</h1>
        <p style={{ color: "red" }}>{error}</p>
      </div>
    );
  }

  if (role !== "admin" && role !== "coordinator") {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h1>Access Restricted</h1>
        <p>Only admins and selected coordinators can view all registrations.</p>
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
      <h1>Manage Event Registrations</h1>
      <p>View members registered for TechWiz events.</p>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {registrations.length === 0 ? (
        <p>No registrations found yet.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginTop: "25px",
              background: "#f8fafc",
            }}
          >
            <thead>
              <tr>
                <th style={cellStyle}>Event</th>
                <th style={cellStyle}>Member ID</th>
                <th style={cellStyle}>Registration Date</th>
                <th style={cellStyle}>Status</th>
              </tr>
            </thead>

            <tbody>
              {registrations.map((item) => (
                <tr key={item.id}>
                  <td style={cellStyle}>
                    {item.events?.title || "Event unavailable"}
                    <br />
                    <small>
                      {item.events?.event_date
                        ? new Date(item.events.event_date).toLocaleString()
                        : ""}
                    </small>
                  </td>

                  <td style={cellStyle}>{item.user_id}</td>

                  <td style={cellStyle}>
                    {new Date(item.registered_at).toLocaleString()}
                  </td>

                  <td style={cellStyle}>{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const cellStyle = {
  padding: "12px",
  border: "1px solid #ddd",
  textAlign: "left",
  color: "#222",
};

export default ManageRegistrations;
