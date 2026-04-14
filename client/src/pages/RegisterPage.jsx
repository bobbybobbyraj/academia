import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerInstitute } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import "./Pages.css";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { applySession, isAuthenticated, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && isAuthenticated) navigate("/", { replace: true });
  }, [authLoading, isAuthenticated, navigate]);
  const [institutionName, setInstitutionName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");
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
    if (password.length < 8) {
      setError("Password must be at least 8 characters. Longer passwords are safer.");
      return;
    }
    setLoading(true);
    try {
      const data = await registerInstitute({
        institutionName,
        abbreviation: abbreviation.trim(),
        email,
        password,
      });
      applySession(data.token, data.institute);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Registration did not succeed. Read the message above the form or try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Create an institute account</h1>
      <p className="page-lead">
        One account per institute (or campus unit, if you prefer). You will use the email and password below to sign in
        and register documents. Members of the public never need an account to check a document.
      </p>

      <form className="card" onSubmit={onSubmit}>
        <label className="label" htmlFor="reg-name">
          Official institution name
        </label>
        <input
          id="reg-name"
          className="text-input"
          value={institutionName}
          onChange={(e) => setInstitutionName(e.target.value)}
          required
          minLength={2}
          maxLength={200}
          autoComplete="organization"
          placeholder="e.g. Riverside College of Arts and Sciences"
        />

        <label className="label" htmlFor="reg-abbr">
          Short name or acronym (optional)
        </label>
        <input
          id="reg-abbr"
          className="text-input"
          placeholder="e.g. RCAS — shown large on verification results"
          value={abbreviation}
          onChange={(e) => setAbbreviation(e.target.value)}
          maxLength={32}
          autoComplete="off"
        />
        <p className="small muted">
          If you enter a short name, it appears prominently when someone verifies a document you registered. The full
          name is always shown as well.
        </p>

        <label className="label" htmlFor="reg-email">
          Email address (your sign-in username)
        </label>
        <input
          id="reg-email"
          type="email"
          className="text-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          placeholder="registrar@your-institution.edu"
        />

        <label className="label" htmlFor="reg-password">
          Password
        </label>
        <input
          id="reg-password"
          type="password"
          className="text-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
        />
        <p className="small muted">Minimum 8 characters. Use a strong password you do not reuse on other sites.</p>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Creating your account…" : "Create institute account"}
        </button>

        <p className="small muted">
          Already have an account? <Link to="/login">Institute sign in</Link>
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
