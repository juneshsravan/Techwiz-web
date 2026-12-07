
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

  // Fetch events and check login status
  const fetchEventsAndRegistrations = async () => {
    setLoading(true);
    setError("");

    // Check whether a user is logged in
    const { data: authData, error: authError } =
      await supabase.auth.getSession();

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const currentUser = authData.session?.user || null;
    setUser(currentUser);

    // Fetch all events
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

    // Fetch registrations if the user is logged in
    if (currentUser) {
      const { data: registrations, error: registrationError } =
        await supabase
          .from("event_registrations")
          .select("event_id")
          .eq("user_id", currentUser.id)
          .eq("status", "registered");

      if (registrationError) {
        setError(registrationError.message);
      } else {
        setRegisteredEventIds(
          (registrations || []).map((item) => item.event_id)
        );
      }
    }

    setLoading(false);
  };

  // Register for an event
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
      setRegisteredEventIds((previous) => [...previous, eventId]);
      setSuccess("You have successfully registered for the event!");
    }

    setRegisteringId(null);
  };

  // Check whether registration is open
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
    <div
      style={{
        padding: "40px 20px",
        maxWidth: "1100px",
        margin: "auto",
      }}
    >
      <h1>TechWiz Events & Activities</h1>

      <p>Explore upcoming events, workshops and activities.</p>

      {loading && <p>Loading events...</p>}

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {success && (
        <p style={{ color: "green" }}>{success}</p>
      )}

      {!loading && !error && events.length === 0 && (
        <p>No events available right now. Check back soon!</p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "24px",
          marginTop: "30px",
        }}
      >
        {events.map((event) => {
          const isRegistered = registeredEventIds.includes(event.id);
          const canRegister = isRegistrationOpen(event);

          return (
            <div
              key={event.id}
              style={{
                padding: "24px",
                border: "1px solid #ddd",
                borderRadius: "14px",
                background: "#f8fafc",
                color: "#222",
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
                <strong>Status:</strong> {event.status}
              </p>

              {isRegistered ? (
                <button disabled>
                  Registered ✓
                </button>
              ) : canRegister ? (
                <button
                  onClick={() => handleRegistration(event.id)}
                  disabled={registeringId === event.id}
                >
                  {registeringId === event.id
                    ? "Registering..."
                    : user
                      ? "Register Now"
                      : "Login to Register"}
                </button>
              ) : (
                <button disabled>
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
