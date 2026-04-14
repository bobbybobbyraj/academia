import { Routes, Route, NavLink, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Home from "./pages/Home.jsx";
import VerifyPage from "./pages/VerifyPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import "./App.css";

export default function App() {
  const { institute, isAuthenticated, loading, logout } = useAuth();

  return (
    <div className="app">
      <header className="header">
        <NavLink to="/" className="brand">
          Academic Authenticity Validator
        </NavLink>
        <nav className="nav nav-main">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Register documents
          </NavLink>
          <NavLink
            to="/verify"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Check a document
          </NavLink>
        </nav>
        <div className="nav-auth">
          {loading ? (
            <span className="nav-muted">Checking sign-in…</span>
          ) : isAuthenticated && institute ? (
            <>
              <span className="institute-pill" title={institute.institutionName}>
                {institute.abbreviation || institute.institutionName}
              </span>
              <button type="button" className="btn-text" onClick={() => logout()}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link-inline">
                Institute sign in
              </Link>
              <Link to="/register" className="btn btn-header">
                Institute sign up
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/verify/:id" element={<VerifyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </main>

      <footer className="footer">
        <p>
          <strong>Who does what:</strong> Colleges and institutes sign in to register PDFs, images, or videos. Each file
          receives a verification number and a digital fingerprint (SHA-256); the original file is not kept on the
          server. <strong>Anyone</strong> can use “Check a document” without signing in—by uploading the same file or by
          entering the verification number—to see whether it matches a registration and which institution registered
          it, when applicable.
        </p>
      </footer>
    </div>
  );
}
