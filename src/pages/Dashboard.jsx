

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import { LogOut, User, ShieldCheck, Clock, Pencil } from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;

      if (!session) {
        navigate("/login", { replace: true });
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, avatar_url, role, membership_status")
        .eq("id", session.user.id)
        .single();

      if (mounted) {
        if (error) {
          console.error("Profile loading error:", error.message);
        } else {
          setProfile(data);
        }
        setLoading(false);
      }
    }

    loadProfile();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          navigate("/login", { replace: true });
        }
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] text-cyan-400">
        Loading TechWiz dashboard...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#050711] p-6 text-white">
        <p>We couldn't load your profile.</p>
        <button onClick={handleLogout} className="text-cyan-400">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050711] p-6 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-white/10 py-5">
        <h1 className="text-2xl font-black">
          TECH<span className="text-cyan-400">WIZ</span>.
        </h1>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-gray-300 hover:border-cyan-400 hover:text-cyan-400"
        >
          <LogOut size={17} />
          Logout
        </button>
      </header>

      <main className="mx-auto max-w-6xl py-14">
        <p className="text-sm font-bold tracking-widest text-cyan-400">
          STUDENT DASHBOARD
        </p>

        <h2 className="mt-4 text-4xl font-black">
          Welcome, {profile.full_name || "TechWiz Member"}!
        </h2>

        <p className="mt-3 text-gray-400">
          Your TechWiz journey starts here.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-7">
            <User className="text-cyan-400" size={35} />

            <h3 className="mt-5 text-xl font-bold">My Profile</h3>

            <p className="mt-3 text-gray-400">
              Name: {profile.full_name || "Not provided"}
            </p>

            <p className="mt-2 break-all text-gray-400">
              Email: {profile.email}
            </p>

            <p className="mt-2 text-gray-400">
              Role: {profile.role}
            </p>

            <button
              onClick={() => navigate("/edit-profile")}
              className="mt-6 flex items-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 font-bold text-black transition hover:bg-cyan-300"
            >
              <Pencil size={18} />
              Edit My Profile
            </button>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-[#0D1323] p-7">
            {profile.membership_status === "approved" ? (
              <ShieldCheck className="text-green-400" size={35} />
            ) : (
              <Clock className="text-yellow-400" size={35} />
            )}

            <h3 className="mt-5 text-xl font-bold">
              Membership Status
            </h3>

            <p className="mt-3 capitalize text-cyan-300">
              {profile.membership_status}
            </p>

            <p className="mt-3 text-sm leading-6 text-gray-400">
              {profile.membership_status === "pending"
                ? "Your membership application is waiting for admin approval."
                : profile.membership_status === "approved"
                ? "Welcome! Your TechWiz membership is approved."
                : "Your membership was not approved. Please contact the club administrators."}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
