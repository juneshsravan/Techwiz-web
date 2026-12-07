
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

function Events() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [user, setUser] = useState(null);
  const [registeredEventIds, setRegisteredEventIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchEventsAndRegistrations();
  }, []);

  const fetchEventsAndRegistrations = async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const currentUser = authData.user;
    setUser(currentUser);

    const { data: eventData, error: eventError } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (eventError) {
      setError(eventError.message);
      setLoading(false);
      return;
    }

    setEvents(eventData || []);

    if (currentUser) {
      const { data: registrations, error: registrationError } =
        await supabase
          .from("event_registrations")
          .select("event_id")
          .eq("user_id", currentUser.id);

      if (registrationError) {
        setError(registrationError.message);
      } else {
        setRegisteredEventIds(
          registrations.map((item) => item.event_id)
        );
      }
    }

    setLoading(false);
  };

  const handleRegistration = async (eventId) => {
    if (!user) {
      navigate("/login");
      return;
    }

    setRegisteringId(eventId);
    setError("");
    setSuccess("");

    const { error: registrationError } = await supabase
      .from("event_registrations")
      .insert({
        event_id: eventId,
        user_id: user.id,
        status: "registered",
      });

    if (registrationError) {
      setError(registrationError.message);
    } else {
      setRegisteredEventIds((previous) => [
        ...previous,
        eventId,
      ]);
      setSuccess("You have successfully registered for the event!");
    }

    setRegisteringId(null);
  };

  const isRegistrationOpen = (event) => {
    const now = new Date();

    return (
      event.status === "upcoming" &&
      new Date(event.event_date) > now &&
      (!event.registration_deadline ||
        new Date(event.registration_deadline) > now)
    );
  };

  return (
    <div style={{
      padding: "40px 20px",
      maxWidth: "1100px",
      margin: "auto"
    }}>
      <h1>TechWiz Events & Activities</h1>

      <p>
        Explore upcoming events, workshops and activities.
      </p>

      {loading && <p>Loading events...</p>}

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {success && (
        <p style={{ color: "green" }}>{success}</p>
      )}

      {!loading && events.length === 0 && !error && (
        <p>No events available right now. Check back soon!</p>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "24px",
        marginTop: "30px"
      }}>
        {events.map((event) => {
          const isRegistered =
            registeredEventIds.includes(event.id);

          const canRegister = isRegistrationOpen(event);

          return (
            <div
              key={event.id}
              style={{
                padding: "24px",
                border: "1px solid #ddd",
                borderRadius: "14px",
                background: "#fff",
                boxShadow: "0 3px 12px rgba(0,0,0,0.06)"
              }}
            >
              <h2>{event.title}</h2>

              <p>{event.description}</p>

              <p>
                <strong>Date:</strong>{" "}
                {new Date(event.event_date).toLocaleString()}
              </p>

              <p>
                <strong>Venue:</strong>{" "}
                {event.venue || "To be announced"}
              </p>

              <p>
                <strong>Status:</strong>{" "}
                {event.status}
              </p>

              {isRegistered ? (
                <button disabled style={{
                  padding: "10px 18px",
                  background: "#198754",
                  color: "white",
                  border: "none",
                  borderRadius: "7px"
                }}>
                  Registered ✓
                </button>
              ) : canRegister ? (
                <button
                  onClick={() => handleRegistration(event.id)}
                  disabled={registeringId === event.id}
                  style={{
                    padding: "10px 18px",
                    background: "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: "7px",
                    cursor: "pointer"
                  }}
                >
                  {registeringId === event.id
                    ? "Registering..."
                    : user
                    ? "Register Now"
                    : "Login to Register"}
                </button>
              ) : (
                <button disabled style={{
                  padding: "10px 18px",
                  background: "#999",
                  color: "white",
                  border: "none",
                  borderRadius: "7px"
                }}>
                  Registration Closed
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Events;
