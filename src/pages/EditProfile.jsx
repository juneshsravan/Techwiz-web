
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import { ArrowLeft, Save, UserRound } from "lucide-react";

export default function EditProfile() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [form, setForm] = useState({
    full_name: "",
    bio: "",
    phone: "",
    domains: "",
    skills: "",
    github_url: "",
    linkedin_url: "",
  });

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        navigate("/login", { replace: true });
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, bio")
        .eq("id", user.id)
        .maybeSingle();

      const { data: details, error: detailsError } = await supabase
        .from("member_details")
        .select("phone, domains, skills, github_url, linkedin_url")
        .eq("id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (profileError || detailsError) {
        setMessage(
          profileError?.message ||
            detailsError?.message ||
            "Unable to load profile."
        );
        setMessageType("error");
      }

      setForm({
        full_name: profile?.full_name || "",
        bio: profile?.bio || "",
        phone: details?.phone || "",
        domains: Array.isArray(details?.domains)
          ? details.domains.join(", ")
          : "",
        skills: Array.isArray(details?.skills)
          ? details.skills.join(", ")
          : "",
        github_url: details?.github_url || "",
        linkedin_url: details?.linkedin_url || "",
      });

      setLoading(false);
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function splitCommaSeparated(value) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async function handleSave(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setMessage("Your session has expired. Please log in again.");
      setMessageType("error");
      setSaving(false);
      navigate("/login", { replace: true });
      return;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name.trim(),
        bio: form.bio.trim(),
      })
      .eq("id", user.id);

    if (profileError) {
      setMessage(profileError.message);
      setMessageType("error");
      setSaving(false);
      return;
    }

    const details = {
      id: user.id,
      phone: form.phone.trim() || null,
      domains: splitCommaSeparated(form.domains),
      skills: splitCommaSeparated(form.skills),
      github_url: form.github_url.trim() || null,
      linkedin_url: form.linkedin_url.trim() || null,
    };

    const { error: detailsError } = await supabase
      .from("member_details")
      .upsert(details, { onConflict: "id" });

    if (detailsError) {
      setMessage(detailsError.message);
      setMessageType("error");
    } else {
      setMessage("Profile updated successfully!");
      setMessageType("success");
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050713] text-cyan-400">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050713] px-6 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-2 rounded-lg border border-cyan-400/30 px-5 py-2 text-cyan-400 transition hover:bg-cyan-400 hover:text-black"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <UserRound className="mb-4 text-cyan-400" size={40} />

          <h1 className="text-3xl font-bold">Edit Your Profile</h1>

          <p className="mt-2 text-gray-400">
            Tell the TechWiz community about yourself.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#0D1323] p-6"
        >
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Full Name
            </label>
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              required
              maxLength={100}
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              About Me
            </label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              rows={4}
              maxLength={500}
              placeholder="Tell us a little about yourself..."
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Phone Number
            </label>
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              maxLength={20}
              placeholder="Your contact number"
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Technical Domains
            </label>
            <input
              name="domains"
              value={form.domains}
              onChange={handleChange}
              placeholder="Web Development, AI/ML, Cybersecurity"
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
            <p className="mt-1 text-xs text-gray-500">
              Separate domains with commas.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Skills
            </label>
            <input
              name="skills"
              value={form.skills}
              onChange={handleChange}
              placeholder="React, Python, UI Design"
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
            <p className="mt-1 text-xs text-gray-500">
              Separate skills with commas.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              GitHub Profile
            </label>
            <input
              name="github_url"
              type="url"
              value={form.github_url}
              onChange={handleChange}
              placeholder="https://github.com/username"
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              LinkedIn Profile
            </label>
            <input
              name="linkedin_url"
              type="url"
              value={form.linkedin_url}
              onChange={handleChange}
              placeholder="https://linkedin.com/in/username"
              className="w-full rounded-lg border border-gray-700 bg-[#101827] p-3 outline-none focus:border-cyan-400"
            />
          </div>

          {message && (
            <div
              role="status"
              className={`rounded-lg border p-3 ${
                messageType === "error"
                  ? "border-red-500/30 bg-red-500/10 text-red-300"
                  : "border-green-500/30 bg-green-500/10 text-green-300"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 py-3 font-bold text-black transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? "Saving Profile..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
