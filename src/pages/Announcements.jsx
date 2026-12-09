
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./Announcements.css";

function Announcements() {
  const navigate = useNavigate();

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setAnnouncements(data || []);
    }

    setLoading(false);
  };

  return (
    <main className="announcements-page">
      <button
        type="button"
        className="announcement-back-home"
        onClick={() => navigate("/")}
      >
        ← Back to Home
      </button>

      <section className="announcements-hero neon-grid">
        <div className="announcements-hero-content">
          <span className="announcements-eyebrow">
            <span className="live-dot"></span>
            TECHWIZ COMMUNITY
          </span>

          <h1>
            Latest <span className="neon-text">Announcements</span>
          </h1>

          <p>
            Stay connected with TechWiz. Discover the latest club
            news, important updates and exciting opportunities.
          </p>
        </div>

        <div className="announcement-hero-decoration">
          <div className="announcement-orbit orbit-one"></div>
          <div className="announcement-orbit orbit-two"></div>
          <div className="announcement-center">TW</div>
        </div>
      </section>

      <section className="announcements-content">
        <div className="announcements-heading">
          <div>
            <span className="section-label">STAY INFORMED</span>
            <h2>Club Updates</h2>
            <p>Everything happening in the TechWiz community.</p>
          </div>

          <span className="announcement-count">
            {announcements.length}{" "}
            {announcements.length === 1
              ? "ANNOUNCEMENT"
              : "ANNOUNCEMENTS"}
          </span>
        </div>

        {loading && (
          <div className="announcements-message">
            <div className="events-spinner"></div>
            <p>Loading announcements...</p>
          </div>
        )}

        {error && (
          <div className="announcement-alert">
            <span>!</span>
            {error}
          </div>
        )}

        {!loading && !error && announcements.length === 0 && (
          <div className="announcements-empty">
            <div className="announcement-empty-icon">✦</div>
            <h3>No announcements yet</h3>
            <p>
              There are no new updates right now.
              Check back soon!
            </p>
          </div>
        )}

        {!loading && !error && announcements.length > 0 && (
          <div className="announcements-grid">
            {announcements.map((item) => (
              <article
                className="announcement-card"
                key={item.id}
              >
                <div className="announcement-card-top">
                  <span className="announcement-category">
                    {item.category || "GENERAL"}
                  </span>
                  <span className="announcement-star">✧</span>
                </div>

                <div className="announcement-icon">✦</div>

                <h3>{item.title}</h3>

                <p className="announcement-message-text">
                  {item.message}
                </p>

                <div className="announcement-card-footer">
                  <span>TECHWIZ UPDATE</span>
                  <small>
                    {new Date(item.created_at).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </small>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Announcements;
