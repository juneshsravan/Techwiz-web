
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./Events.css";

function Events() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchEvents = async () => {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });

      if (!isMounted) return;

      if (error) {
        setError(error.message);
      } else {
        setEvents(data || []);
      }

      setLoading(false);
    };

    fetchEvents();

    return () => {
      isMounted = false;
    };
  }, []);

  const scrollToEvents = () => {
    document.getElementById("events-list")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const formatDate = (date) => {
    if (!date) return "Date to be announced";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="events-page">
      {/* Back to Home */}
      <div className="events-top-navigation">
        <button
          type="button"
          className="events-back-home"
          onClick={() => navigate("/")}
        >
          <span>←</span> Back to Home
        </button>
      </div>

      {/* Hero Section */}
      <section className="events-hero neon-grid">
        <div className="events-hero-content">
          <span className="events-eyebrow">
            <span className="events-live-dot"></span>
            TECHWIZ COMMUNITY
          </span>

          <h1>
            Explore Our
            <span className="events-gradient-text"> Events</span>
          </h1>

          <p>
            Discover workshops, exciting activities and technology
            experiences. Learn, connect and grow with the TechWiz
            community.
          </p>

          <button
            type="button"
            className="events-explore-button"
            onClick={scrollToEvents}
          >
            Explore Events <span>↓</span>
          </button>
        </div>

        <div className="events-hero-decoration">
          <div className="events-orbit events-orbit-one"></div>
          <div className="events-orbit events-orbit-two"></div>
          <div className="events-orbit events-orbit-three"></div>

          <div className="events-orbit-center">
            <span>TW</span>
          </div>
        </div>
      </section>

      {/* Events Listing */}
      <section className="events-content" id="events-list">
        <div className="events-section-heading">
          <div>
            <span className="events-section-label">
              WHAT'S HAPPENING
            </span>

            <h2>Upcoming Events</h2>

            <p>
              Join us for exciting learning experiences and
              unforgettable moments.
            </p>
          </div>

          <span className="events-count">
            {events.length} {events.length === 1 ? "EVENT" : "EVENTS"}
          </span>
        </div>

        {loading && (
          <div className="events-loading">
            <div className="events-spinner"></div>
            <p>Loading events...</p>
          </div>
        )}

        {error && (
          <div className="events-error">
            <span>!</span>
            <div>
              <h3>Unable to load events</h3>
              <p>{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="events-empty">
            <div className="events-empty-icon">✦</div>

            <h3>No events available yet</h3>

            <p>
              We're preparing exciting experiences for you.
              Check back soon!
            </p>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="events-grid">
            {events.map((event) => (
              <article className="event-card" key={event.id}>
                <div className="event-card-top">
                  <span className="event-category">
                    {event.category || "TECHWIZ EVENT"}
                  </span>

                  <span className="event-star">✧</span>
                </div>

                <div className="event-card-icon">✦</div>

                <h3>{event.title}</h3>

                <p className="event-description">
                  {event.description ||
                    "Join the TechWiz community for an exciting experience."}
                </p>

                <div className="event-details">
                  <div className="event-detail">
                    <span className="event-detail-icon">◷</span>
                    <span>{formatDate(event.event_date)}</span>
                  </div>

                  <div className="event-detail">
                    <span className="event-detail-icon">⌖</span>
                    <span>{event.venue || "Venue to be announced"}</span>
                  </div>
                </div>

                <div className="event-card-footer">
                  <span>TECHWIZ COMMUNITY</span>

                  <span className="event-status">
                    {event.status || "Upcoming"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Events;
