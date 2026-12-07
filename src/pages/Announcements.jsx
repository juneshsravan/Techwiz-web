
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

function Announcements() {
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
    <div style={{
      padding: "40px 20px",
      maxWidth: "1100px",
      margin: "auto"
    }}>
      <h1>TechWiz Announcements</h1>
      <p>Stay updated with the latest club news and updates.</p>

      {loading && <p>Loading announcements...</p>}

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {!loading && !error && announcements.length === 0 && (
        <p>No announcements available right now. Check back soon!</p>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "20px",
        marginTop: "30px"
      }}>
        {announcements.map((item) => (
          <div
            key={item.id}
            style={{
              padding: "24px",
              border: "1px solid #ddd",
              borderRadius: "12px",
              background: "#f8fafc",
              color: "#222"
            }}
          >
            <p><strong>{item.category}</strong></p>
            <h2>{item.title}</h2>
            <p>{item.message}</p>
            <small>
              {new Date(item.created_at).toLocaleString()}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Announcements;
