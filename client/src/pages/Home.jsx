import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { uploadDocument, uploadBulkDocuments } from "../api.js";
import InstituteCallout from "../components/InstituteCallout.jsx";
import "./Pages.css";

const FILE_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov,application/pdf,image/*,video/*";

function escapeCsvCell(value) {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadBulkCsv(results) {
  const header = ["Status", "File name", "Verification ID", "Verification link", "Error note"];
  const lines = [header.map(escapeCsvCell).join(",")];
  for (const r of results) {
    if (r.status === "ok") {
      lines.push(
        ["ok", r.originalFilename, r.verificationId, r.verificationUrl, ""].map(escapeCsvCell).join(",")
      );
    } else {
      lines.push(
        ["error", r.originalFilename, "", "", r.error || ""].map(escapeCsvCell).join(",")
      );
    }
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bulk-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Home() {
  const { isAuthenticated, institute, loading: authLoading } = useAuth();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [bulkFiles, setBulkFiles] = useState([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const [bulkResult, setBulkResult] = useState(null);

  function onFileChange(e) {
    setError("");
    setResult(null);
    const f = e.target.files?.[0];
    setFile(f || null);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!file) {
      setError("Select a PDF, image, or video file before clicking “Register this file”.");
      return;
    }
    setLoading(true);
    try {
      const data = await uploadDocument(file);
      setResult(data);
    } catch (err) {
      setError(err.message || "Upload failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function onBulkFilesChange(e) {
    setBulkError("");
    setBulkResult(null);
    const list = e.target.files ? Array.from(e.target.files) : [];
    setBulkFiles(list);
  }

  async function onBulkSubmit(e) {
    e.preventDefault();
    setBulkError("");
    setBulkResult(null);
    if (!bulkFiles.length) {
      setBulkError("Select at least one file using “Choose multiple files”, then click Register all selected files.");
      return;
    }
    setBulkLoading(true);
    try {
      const data = await uploadBulkDocuments(bulkFiles);
      setBulkResult(data);
    } catch (err) {
      setBulkError(err.message || "Bulk registration failed. Check your connection and try again.");
    } finally {
      setBulkLoading(false);
    }
  }

  if (authLoading) {
    return (
      <div className="page">
        <p className="page-lead">Checking whether you are signed in…</p>
      </div>
    );
  }

  if (!isAuthenticated || !institute) {
    return (
      <div className="page">
        <h1 className="page-title">Register academic files</h1>
        <p className="page-lead">
          Only <strong>authorized staff at a college or institute</strong> can register files. Create an institute
          account with your full institution name and email, or sign in if you already have one. The public can{" "}
          <Link to="/verify">check whether a document is registered</Link> without any login.
        </p>
        <div className="card auth-gate-card">
          <p className="label">Institute staff access</p>
          <p className="small muted">
            After you sign in, every file you register is labeled with your institution’s name on the public verification
            page. You can register one file at a time or many at once (bulk) from the same screen once you are signed in.
          </p>
          <div className="auth-gate-actions">
            <Link to="/login" className="btn btn-primary">
              Institute sign in
            </Link>
            <Link to="/register" className="btn btn-secondary">
              Create institute account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">Register documents for your institute</h1>
      <p className="page-lead">
        You are signed in as <strong>{institute.institutionName}</strong>
        {institute.abbreviation ? (
          <>
            {" "}
            (short name: <strong>{institute.abbreviation}</strong>)
          </>
        ) : null}
        . Each registration creates a unique verification number and a secure fingerprint of the file. Verifiers will
        see your institution when they check a matching file or number.
      </p>

      <form className="card" onSubmit={onSubmit}>
        <h2 className="section-title">Register one file</h2>
        <p className="small muted">
          Allowed: PDF, JPEG, PNG, GIF, WebP, MP4, WebM, MOV. Maximum size per file is set on the server (often 10 MB per
          file unless your administrator changed it).
        </p>
        <label className="label" htmlFor="doc-file">
          File to register
        </label>
        <input
          id="doc-file"
          type="file"
          accept={FILE_ACCEPT}
          onChange={onFileChange}
          disabled={loading}
        />

        <button type="submit" className="btn btn-primary" disabled={loading || !file}>
          {loading ? "Registering…" : "Register this file"}
        </button>
      </form>

      {error ? (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="card result-card">
          {result.registeredBy ? <InstituteCallout registeredBy={result.registeredBy} /> : null}
          <div className="banner banner-success" role="status">
            {result.message || "Registration completed."}
          </div>
          <p className="result-label">Verification number (give this to students or employers)</p>
          <p className="verification-id">{result.verificationId}</p>
          <p className="hint">
            Anyone with this number—or the QR code or link below—can open the public “Check a document” page and confirm
            that a file they have is the same one you registered.
          </p>
          {result.qrCodeDataUrl ? (
            <div className="qr-wrap">
              <img
                src={result.qrCodeDataUrl}
                alt="QR code that opens the public verification page for this registration"
                width={220}
                height={220}
              />
            </div>
          ) : null}
          {result.verificationUrl ? (
            <p className="small muted">
              Direct link to the verification page:{" "}
              <a href={result.verificationUrl}>{result.verificationUrl}</a>
            </p>
          ) : null}
        </div>
      ) : null}

      <form className="card bulk-card" onSubmit={onBulkSubmit}>
        <h2 className="section-title">Register many files at once</h2>
        <p className="small muted">
          Select multiple PDFs, images, or videos in one step. The server accepts up to{" "}
          <strong>50 files per batch by default</strong> (your IT team can change this with the environment variable{" "}
          <code className="inline-code">BULK_MAX_FILES</code> on the server, up to 200). After processing, you will see a
          table of results and can download a CSV listing each file’s verification number and link. QR codes are only
          generated for single-file registration so bulk stays fast.
        </p>
        <label className="label" htmlFor="bulk-files">
          Files to register (hold Ctrl or Shift to select many)
        </label>
        <input
          id="bulk-files"
          type="file"
          accept={FILE_ACCEPT}
          multiple
          onChange={onBulkFilesChange}
          disabled={bulkLoading}
        />
        <p className="small muted">
          {bulkFiles.length
            ? `${bulkFiles.length} file(s) ready to register.`
            : "No files selected yet. Use the file picker above."}
        </p>
        <button type="submit" className="btn btn-primary" disabled={bulkLoading || bulkFiles.length === 0}>
          {bulkLoading ? "Registering selected files…" : "Register all selected files"}
        </button>
      </form>

      {bulkError ? (
        <div className="banner banner-error" role="alert">
          {bulkError}
        </div>
      ) : null}

      {bulkResult ? (
        <div className="card result-card">
          {bulkResult.registeredBy ? <InstituteCallout registeredBy={bulkResult.registeredBy} /> : null}
          <div
            className={
              bulkResult.failCount > 0 ? "banner banner-warn" : "banner banner-success"
            }
            role="status"
          >
            <strong>
              {bulkResult.successCount} file(s) registered successfully
              {bulkResult.failCount ? ` · ${bulkResult.failCount} file(s) failed` : ""}
            </strong>
            <span className="block">{bulkResult.message}</span>
          </div>
          <div className="bulk-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => downloadBulkCsv(bulkResult.results)}
            >
              Download spreadsheet (CSV)
            </button>
          </div>
          <div className="bulk-table-wrap">
            <table className="bulk-table">
              <thead>
                <tr>
                  <th>Result</th>
                  <th>File name</th>
                  <th>Verification number</th>
                  <th>Verification page</th>
                </tr>
              </thead>
              <tbody>
                {bulkResult.results.map((row, i) => (
                  <tr key={`${row.verificationId || row.originalFilename}-${i}`}>
                    <td>{row.status === "ok" ? "Registered" : "Failed"}</td>
                    <td>{row.originalFilename}</td>
                    <td className="mono">{row.verificationId || "—"}</td>
                    <td>
                      {row.verificationUrl ? (
                        <a href={row.verificationUrl} className="bulk-link">
                          Open check page
                        </a>
                      ) : (
                        <span className="small muted">{row.error || "—"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
