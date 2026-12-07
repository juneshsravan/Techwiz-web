
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./Events.css";

function Events() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [user, setUser] = useState(null);
  const [registeredEventIds, setRegisteredEventIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchEventsAndRegistrations();
  }, []);

  const fetchEventsAndRegistrations = async () => {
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
          .eq("user_id", currentUser.id)
          .eq("status", "registered");

      if (registrationError) {
        setError(registrationError.message);
      } else {
        setRegisteredEventIds(
          (registrations || []).map((item) => item.event_id)
        );
      }
    } else {
      setRegisteredEventIds([]);
    }

    setLoading(false);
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

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <main className="events-page">
      <section className="events-hero neon-grid">
        <div className="events-hero-content">
          <span className="events-eyebrow">
            <span className="live-dot"></span>
            TECHWIZ COMMUNITY
          </span>

          <h1>
            Explore Our <span className="neon-text">Events</span>
          </h1>

          <p>
            Discover workshops, exciting activities and technology
            experiences. Learn, connect and grow with the TechWiz community.
          </p>

          <a href="#events-list" className="events-explore-btn">
            Explore Events <span>↓</span>
          </a>
        </div>

        <div className="events-hero-decoration">
          <div className="orbit orbit-one"></div>
          <div className="orbit orbit-two"></div>
          <div className="orbit-center">TW</div>
        </div>
      </section>

      <section className="events-content" id="events-list">
        <div className="events-section-heading">
          <div>
            <span className="section-label">WHAT'S HAPPENING</span>
            <h2>Events & Activities</h2>
            <p>Find your next opportunity to learn and innovate.</p>
          </div>

          <span className="events-count">
            {events.length} {events.length === 1 ? "EVENT" : "EVENTS"}
          </span>
        </div>

        {loading && (
          <div className="events-message">
            <div className="events-spinner"></div>
            <p>Loading exciting events...</p>
          </div>
        )}

        {error && (
          <div className="events-alert error-alert">
            <span>!</span>
            {error}
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="events-empty">
            <div className="empty-icon">✦</div>
            <h3>No events available yet</h3>
            <p>New opportunities are coming soon. Stay connected!</p>
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="events-grid">
            {events.map((event) => {
              const isRegistered = registeredEventIds.includes(event.id);
              const canRegister = isRegistrationOpen(event);

              return (
                <article className="event-card" key={event.id}>
                  <div className="event-card-top">
                    <span className={`event-status status-${event.status}`}>
                      {event.status}
                    </span>
                    <span className="event-star">✧</span>
                  </div>

                  <div className="event-date-box">
                    <span className="event-date-day">
                      {new Date(event.event_date).getDate()}
                    </span>
                    <span className="event-date-month">
                      {new Date(event.event_date).toLocaleDateString("en-IN", {
                        month: "short",
                      })}
                    </span>
                  </div>

                  <h3>{event.title}</h3>

                  <p className="event-description">
                    {event.description || "More details coming soon."}
                  </p>

                  <div className="event-details">
                    <div className="event-detail">
                      <span className="detail-icon">◷</span>
                      <span>
                        {formatDate(event.event_date)} ·{" "}
                        {formatTime(event.event_date)}
                      </span>
                    </div>

                    <div className="event-detail">
                      <span className="detail-icon">⌖</span>
                      <span>{event.venue || "Venue to be announced"}</span>
                    </div>
                  </div>

                  <div className="event-card-footer">
                    {isRegistered ? (
                      <button className="event-btn registered-btn" disabled>
                        ✓ Registered
                      </button>
                    ) : canRegister ? (
                      <button
                        className="event-btn register-btn"
                        onClick={() => navigate(`/events/${event.id}`)}
                      >
                        View Details & Register →
                      </button>
                    ) : (
                      <button className="event-btn closed-btn" disabled>
                        Registration Closed
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Events;
