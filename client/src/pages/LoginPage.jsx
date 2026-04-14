import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginInstitute } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import "./Pages.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const { applySession, isAuthenticated, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && isAuthenticated) navigate("/", { replace: true });
  }, [authLoading, isAuthenticated, navigate]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (authLoading) {
    return (
      <div className="page">
        <p className="page-lead">Checking whether you are already signed in…</p>
      </div>
    );
  }
  if (isAuthenticated) return null;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await loginInstitute({ email, password });
      applySession(data.token, data.institute);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Sign-in failed. Check the email and password, or create an account first.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Institute sign in</h1>
      <p className="page-lead">
        Sign in with the email and password you used when you created your institute account. After signing in you can
        register documents and use bulk registration. Checking documents stays open to everyone without login.
      </p>

      <form className="card" onSubmit={onSubmit}>
        <label className="label" htmlFor="login-email">
          Email address
        </label>
        <input
          id="login-email"
          type="email"
          className="text-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          placeholder="Same email you used at sign up"
        />

        <label className="label" htmlFor="login-password">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          className="text-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Signing you in…" : "Sign in"}
        </button>

        <p className="small muted">
          First time here? <Link to="/register">Create an institute account</Link>
        </p>
      </form>

      {error ? (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
}
