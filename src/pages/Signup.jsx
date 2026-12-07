
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import { Zap, Eye, EyeOff } from "lucide-react";

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.full_name.trim(),
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (data.session) {
      navigate("/dashboard");
    } else {
      setMessage(
        "Account created! Please check your email and verify your account before logging in."
      );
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
          Join the Community
        </h1>

        <p className="mt-3 text-center text-gray-400">
          Create your TechWiz student account.
        </p>

        <form onSubmit={handleSignup} className="mt-8 space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Full Name
            </label>
            <input
              required
              type="text"
              value={form.full_name}
              onChange={(e) =>
                setForm({ ...form, full_name: e.target.value })
              }
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-white/10 bg-[#080D1B] px-4 py-3 outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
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
                minLength={8}
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                placeholder="Create a password"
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
            <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-cyan-500/10 p-3 text-sm text-cyan-300">
              {message}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-cyan-400 py-3 font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          Already a member?{" "}
          <Link to="/login" className="font-bold text-cyan-400">
            Login
          </Link>
        </p>

        <Link to="/" className="mt-5 block text-center text-sm text-gray-500 hover:text-cyan-400">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
