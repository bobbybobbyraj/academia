import "./InstituteCallout.css";

export default function InstituteCallout({ registeredBy }) {
  if (registeredBy?.institutionName) {
    return (
      <div className="institute-callout" role="region" aria-label="Institution that registered this document">
        <div className="institute-callout-inner">
          <p className="institute-callout-eyebrow">Registered under this institution</p>
          {registeredBy.abbreviation ? (
            <p className="institute-callout-abbr">{registeredBy.abbreviation}</p>
          ) : null}
          <p className="institute-callout-name">{registeredBy.institutionName}</p>
          <p className="institute-callout-note">
            This document was registered by a signed-in representative of the institution above. Checking a document here
            does not require an account or password—only the file or the verification number.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="institute-callout institute-callout-muted"
      role="region"
      aria-label="Institution information not stored"
    >
      <div className="institute-callout-inner">
        <p className="institute-callout-eyebrow">Institution on record</p>
        <p className="institute-callout-name">No institution name stored for this entry</p>
        <p className="institute-callout-note">
          This registration was created before institution names were saved, or outside an institute account. The
          document fingerprint and verification number are still valid for checking whether a file matches.
        </p>
      </div>
    </div>
  );
}
