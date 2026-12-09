
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import { Zap, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Authenticate with Supabase
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError) {
        setError(authError.message);
        return;
      }

      const user = authData.user;

      if (!user) {
        setError("Unable to retrieve your account. Please try again.");
        return;
      }

      // Fetch the user's profile and role
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role, membership_status")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setError(
          "Your profile could not be found. Please contact the TechWiz administrator."
        );
        return;
      }

      const role = (profile.role || "member").toLowerCase();
      const membershipStatus = (
        profile.membership_status || "pending"
      ).toLowerCase();

      // Admin accounts go directly to the Admin Portal
      if (role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      // Lead accounts go to Lead Portal
      if (role === "lead") {
        if (membershipStatus !== "approved") {
          setError(
            "Your membership is awaiting approval. Please contact the administrator."
          );
          return;
        }

        navigate("/lead", { replace: true });
        return;
      }

      // Regular members
      if (membershipStatus !== "approved") {
        navigate("/dashboard", { replace: true });
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError("Unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050711] px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-cyan-400/20 bg-[#0D1323] p-8 shadow-[0_0_45px_rgba(0,229,255,0.08)]">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <Zap className="text-cyan-400" size={30} />
          <span className="text-3xl font-black">
            TECH<span className="text-cyan-400">WIZ</span>.
          </span>
        </Link>

        <h1 className="text-center text-3xl font-bold">
          Welcome Back
        </h1>

        <p className="mt-3 text-center text-gray-400">
          Login to your TechWiz account.
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-lg border border-white/10 bg-[#080D1B] px-4 py-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Password
            </label>

            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-white/10 bg-[#080D1B] px-4 py-3 pr-12 outline-none focus:border-cyan-400"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3 text-gray-400"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400"
            >
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-cyan-400 py-3 font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          New to TechWiz?{" "}
          <Link to="/signup" className="font-bold text-cyan-400">
            Create Account
          </Link>
        </p>

        <Link
          to="/"
          className="mt-5 block text-center text-sm text-gray-500 hover:text-cyan-400"
        >
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
