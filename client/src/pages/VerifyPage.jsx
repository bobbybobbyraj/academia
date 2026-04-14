import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchVerification, compareDocument, verifyByUploadedFile } from "../api.js";
import InstituteCallout from "../components/InstituteCallout.jsx";
import "./Pages.css";

const FILE_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov,application/pdf,image/*,video/*";

export default function VerifyPage() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const [inputId, setInputId] = useState(routeId || "");
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const [verifyFile, setVerifyFile] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileOutcome, setFileOutcome] = useState(null);

  const [compareFile, setCompareFile] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResult, setCompareResult] = useState(null);

  useEffect(() => {
    setInputId(routeId || "");
  }, [routeId]);

  useEffect(() => {
    if (!routeId) {
      setRecord(null);
      setNotFound(false);
      setLoading(false);
      setCompareResult(null);
      return;
    }

    let cancelled = false;
    setError("");
    setRecord(null);
    setNotFound(false);
    setCompareResult(null);
    setCompareFile(null);
    setFileOutcome(null);
    setLoading(true);

    (async () => {
      try {
        const { ok, data } = await fetchVerification(routeId);
        if (cancelled) return;
        if (ok && data.status === "VALID") {
          setRecord(data);
          setNotFound(false);
        } else if (data.status === "NOT_FOUND") {
          setNotFound(true);
          setRecord(null);
        } else if (data.status === "INVALID_ID") {
          setNotFound(false);
          setRecord(null);
          setError(data.message || "That value is not a valid verification number.");
        } else {
          setError(data.message || "The lookup could not be completed. Try again.");
        }
      } catch {
        if (!cancelled) {
          setError(
            "Could not reach the verification service. Make sure the API server is running (for example npm run dev in the server folder) and try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [routeId]);

  async function onVerifyByFile(e) {
    e.preventDefault();
    setError("");
    setFileOutcome(null);
    setRecord(null);
    setNotFound(false);
    setCompareResult(null);
    if (!verifyFile) {
      setError("Choose a PDF, image, or video file, then click “Check this file”.");
      return;
    }
    setFileLoading(true);
    try {
      const { ok, data } = await verifyByUploadedFile(verifyFile);
      if (ok && data.status === "VALID") {
        setFileOutcome({ type: "valid", data });
      } else if (data.status === "NOT_FOUND") {
        setFileOutcome({ type: "not_found", data });
      } else {
        setError(data.error || data.message || "The file check could not be completed.");
      }
    } catch {
      setError(
        "Could not reach the verification service. Make sure the API server is running and try again."
      );
    } finally {
      setFileLoading(false);
    }
  }

  function onSubmitId(e) {
    e.preventDefault();
    const trimmed = inputId.trim();
    setError("");
    setFileOutcome(null);
    if (!trimmed) {
      setError(
        "Paste the full verification number (UUID), or use “Check by file” above if you do not have the number."
      );
      return;
    }
    navigate(`/verify/${trimmed}`, { replace: true });
  }

  async function onCompare(e) {
    e.preventDefault();
    setCompareResult(null);
    if (!record?.verificationId || !compareFile) {
      setError("Choose a file to compare, then click “Compare to registered file”.");
      return;
    }
    setCompareLoading(true);
    setError("");
    try {
      const data = await compareDocument(record.verificationId, compareFile);
      setCompareResult(data);
    } catch (err) {
      setError(err.message || "Comparison could not be completed.");
    } finally {
      setCompareLoading(false);
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Check a document</h1>
      <p className="page-lead">
        You do <strong>not</strong> need an account. Either upload the PDF, image, or video you want to check (we compare
        the full digital fingerprint), or enter the verification number you were given. If an institute registered the
        file, you will see that institution’s name when there is a match.
      </p>

      <section className="card verify-section" aria-labelledby="verify-file-heading">
        <h2 id="verify-file-heading" className="section-title">
          Step 1 — Check by uploading the file
        </h2>
        <p className="small muted">
          We compute a SHA-256 fingerprint of the entire file. If it matches a registration, you get a positive result.
          Renaming the file does not change the outcome; editing or re-exporting the document does.
        </p>
        <form onSubmit={onVerifyByFile} className="verify-file-form">
          <input
            type="file"
            accept={FILE_ACCEPT}
            onChange={(e) => {
              setFileOutcome(null);
              setVerifyFile(e.target.files?.[0] || null);
            }}
            disabled={fileLoading}
          />
          <button type="submit" className="btn btn-primary" disabled={fileLoading || !verifyFile}>
            {fileLoading ? "Checking file…" : "Check this file"}
          </button>
        </form>
      </section>

      {error ? (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      ) : null}

      {fileOutcome?.type === "valid" ? (
        <div className="card result-card">
          <InstituteCallout registeredBy={fileOutcome.data.registeredBy} />
          <div className="banner banner-success" role="status">
            <strong>Match found</strong>
            <span className="block">{fileOutcome.data.message}</span>
          </div>
          <dl className="details">
            <dt>SHA-256 fingerprint (content hash)</dt>
            <dd className="fingerprint">{fileOutcome.data.contentFingerprint}</dd>
            <dt>Date and time registered</dt>
            <dd>{new Date(fileOutcome.data.registeredAt).toLocaleString()}</dd>
            <dt>File name stored when registered</dt>
            <dd>{fileOutcome.data.originalFilename}</dd>
            <dt>Verification number</dt>
            <dd className="fingerprint">{fileOutcome.data.verificationId}</dd>
          </dl>
          {fileOutcome.data.totalRegistrations > 1 ? (
            <>
              <p className="small muted">
                The same file content was registered {fileOutcome.data.totalRegistrations} separate times (newest
                listed first). Each line is one registration and may be under a different institute:
              </p>
              <ul className="multi-reg-list">
                {(fileOutcome.data.allRegistrations || []).map((row) => (
                  <li key={row.verificationId}>
                    <strong>{row.registeredBy?.abbreviation || row.registeredBy?.institutionName || "—"}</strong>
                    {row.registeredBy?.abbreviation && row.registeredBy?.institutionName
                      ? ` — ${row.registeredBy.institutionName}`
                      : null}
                    {" · "}
                    {new Date(row.registeredAt).toLocaleString()}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}

      {fileOutcome?.type === "not_found" ? (
        <div className="card result-card">
          <div className="banner banner-error" role="status">
            <strong>No registration for this file</strong>
            <span className="block">{fileOutcome.data.message}</span>
          </div>
          <p className="small muted">Fingerprint computed from your upload (for your records):</p>
          <p className="verification-id word-break">{fileOutcome.data.contentFingerprint}</p>
        </div>
      ) : null}

      <section className="card verify-section muted-section" aria-labelledby="verify-id-heading">
        <h2 id="verify-id-heading" className="section-title">
          Step 2 — Check by verification number
        </h2>
        <p className="small muted">
          Use this when you have the UUID printed on a certificate, sent by email, or encoded in a QR code. Paste the
          entire string, including hyphens.
        </p>
        <form onSubmit={onSubmitId}>
          <label className="label" htmlFor="verify-id">
            Verification number (UUID)
          </label>
          <input
            id="verify-id"
            type="text"
            className="text-input"
            placeholder="Example: 550e8400-e29b-41d4-a716-446655440000"
            value={inputId}
            onChange={(e) => setInputId(e.target.value)}
            disabled={loading && Boolean(routeId)}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="btn btn-secondary" disabled={loading && Boolean(routeId)}>
            {loading && routeId ? "Looking up…" : "Look up this number"}
          </button>
        </form>
      </section>

      {!loading && routeId && notFound ? (
        <div className="banner banner-error" role="status">
          <strong>Unknown verification number</strong>
          <span className="block">
            This number is not registered in this system. Check for typos, or ask the issuing office to confirm the
            number and that they used this registry.
          </span>
        </div>
      ) : null}

      {!loading && record ? (
        <div className="card result-card">
          <InstituteCallout registeredBy={record.registeredBy} />
          <div className="banner banner-success" role="status">
            <strong>Verification number is valid</strong>
            <span className="block">
              This number exists in the database. Details below show when it was registered and the file name that was
              stored at registration time.
            </span>
          </div>
          <dl className="details">
            <dt>Date and time registered</dt>
            <dd>{new Date(record.registeredAt).toLocaleString()}</dd>
            <dt>File name stored at registration</dt>
            <dd>{record.originalFilename}</dd>
          </dl>

          <hr className="divider" />
          <h2 className="section-title">Optional — Prove your copy matches</h2>
          <p className="small muted">
            Upload a file from your computer. We will tell you whether it is <strong>identical</strong> to the file that
            was registered under this number (same bytes, same fingerprint).
          </p>
          <form onSubmit={onCompare}>
            <input
              type="file"
              accept={FILE_ACCEPT}
              onChange={(e) => {
                setCompareResult(null);
                setCompareFile(e.target.files?.[0] || null);
              }}
              disabled={compareLoading}
            />
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={compareLoading || !compareFile}
            >
              {compareLoading ? "Comparing…" : "Compare to registered file"}
            </button>
          </form>
          {compareResult ? (
            <div
              className={
                compareResult.match ? "banner banner-success mt" : "banner banner-warn mt"
              }
              role="status"
            >
              {compareResult.message}
              {compareResult.registeredBy ? (
                <span className="block small mt">
                  Registration is attributed to:{" "}
                  <strong>
                    {compareResult.registeredBy.abbreviation
                      ? `${compareResult.registeredBy.abbreviation} — `
                      : null}
                    {compareResult.registeredBy.institutionName}
                  </strong>
                </span>
              ) : null}
              {compareResult.contentFingerprint ? (
                <span className="block small muted mt">
                  SHA-256 fingerprint of the file you uploaded: {compareResult.contentFingerprint}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
