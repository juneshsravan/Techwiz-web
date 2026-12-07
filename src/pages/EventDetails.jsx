
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./EventDetails.css";

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [user, setUser] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    setLoading(true);
    setError("");

    const { data: authData, error: authError } =
      await supabase.auth.getSession();

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const currentUser = authData.session?.user || null;
    setUser(currentUser);

    const { data: eventData, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (eventError) {
      setError(eventError.message);
      setLoading(false);
      return;
    }

    if (!eventData) {
      setError("Event not found.");
      setLoading(false);
      return;
    }

    setEvent(eventData);

    if (currentUser) {
      const { data: registration, error: registrationError } =
        await supabase
          .from("event_registrations")
          .select("id")
          .eq("event_id", id)
          .eq("user_id", currentUser.id)
          .eq("status", "registered")
          .maybeSingle();

      if (registrationError) {
        setError(registrationError.message);
      } else {
        setIsRegistered(!!registration);
      }
    }

    setLoading(false);
  };

  const isRegistrationOpen = () => {
    if (!event) return false;

    const now = new Date();

    return (
      event.status === "upcoming" &&
      new Date(event.event_date) > now &&
      (!event.registration_deadline ||
        new Date(event.registration_deadline) > now)
    );
  };

  const handleRegistration = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setRegistering(true);
    setError("");

    const { error: registrationError } = await supabase
      .from("event_registrations")
      .insert({
        event_id: event.id,
        user_id: user.id,
        status: "registered",
      });

    if (registrationError) {
      setError(
        registrationError.code === "23505"
          ? "You are already registered for this event."
          : registrationError.message
      );

      if (registrationError.code === "23505") {
        setIsRegistered(true);
      }
    } else {
      setIsRegistered(true);
      setSuccess(true);
      setShowConfirmation(false);
    }

    setRegistering(false);
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

  if (loading) {
    return (
      <main className="event-details-page">
        <div className="details-loading">
          <div className="events-spinner"></div>
          Loading event details...
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="event-details-page">
        <div className="details-error">
          <h2>Event unavailable</h2>
          <p>{error || "We couldn't find this event."}</p>
          <button onClick={() => navigate("/events")}>
            Back to Events
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="event-details-page neon-grid">
      <div className="event-details-container">
        <button
          className="back-events-btn"
          onClick={() => navigate("/events")}
        >
          ← Back to Events
        </button>

        <section className="event-details-card">
          <div className="details-status-row">
            <span className={`event-status status-${event.status}`}>
              {event.status}
            </span>
            <span className="details-category">TECHWIZ EVENT</span>
          </div>

          <span className="section-label">EVENT INFORMATION</span>

          <h1>{event.title}</h1>

          <p className="details-description">
            {event.description || "More event information coming soon."}
          </p>

          <div className="details-information-grid">
            <div className="details-info-item">
              <span className="detail-icon">◷</span>
              <div>
                <small>DATE</small>
                <p>{formatDate(event.event_date)}</p>
              </div>
            </div>

            <div className="details-info-item">
              <span className="detail-icon">◴</span>
              <div>
                <small>TIME</small>
                <p>{formatTime(event.event_date)}</p>
              </div>
            </div>

            <div className="details-info-item">
              <span className="detail-icon">⌖</span>
              <div>
                <small>VENUE</small>
                <p>{event.venue || "To be announced"}</p>
              </div>
            </div>

            <div className="details-info-item">
              <span className="detail-icon">◷</span>
              <div>
                <small>REGISTRATION DEADLINE</small>
                <p>
                  {event.registration_deadline
                    ? formatDate(event.registration_deadline)
                    : "Not specified"}
                </p>
              </div>
            </div>
          </div>

          {error && <div className="details-error-message">{error}</div>}

          {success && (
            <div className="details-success-message">
              ✓ Your registration has been confirmed successfully!
            </div>
          )}

          {isRegistered ? (
            <button className="details-registered-btn" disabled>
              ✓ You are Registered
            </button>
          ) : isRegistrationOpen() ? (
            <button
              className="details-register-btn"
              onClick={() =>
                user
                  ? setShowConfirmation(true)
                  : navigate("/login")
              }
            >
              {user ? "Register for this Event →" : "Login to Register →"}
            </button>
          ) : (
            <button className="details-closed-btn" disabled>
              Registration Closed
            </button>
          )}
        </section>

        {showConfirmation && (
          <div
            className="confirmation-overlay"
            onClick={() => setShowConfirmation(false)}
          >
            <div
              className="confirmation-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirmation-icon">?</div>

              <h2>Confirm Registration</h2>

              <p>
                Are you sure you want to register for{" "}
                <strong>{event.title}</strong>?
              </p>

              <div className="confirmation-actions">
                <button
                  className="cancel-confirm-btn"
                  onClick={() => setShowConfirmation(false)}
                  disabled={registering}
                >
                  Cancel
                </button>

                <button
                  className="confirm-register-btn"
                  onClick={handleRegistration}
                  disabled={registering}
                >
                  {registering ? "Registering..." : "Yes, Register"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default EventDetails;
