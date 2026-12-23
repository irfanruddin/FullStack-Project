import { useState } from "react";

export function Field({ label, error, children, hint }) {
  return (
    <div className="mb-4">
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="text-xs text-muted mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-700 mt-1" role="alert">{error}</p>}
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  placeholder = "Enter your password",
  autoComplete,
  className = "",
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className={`input pr-16 ${className}`}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={() => setShow((visible) => !visible)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-gold-dark transition-colors hover:bg-mist/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
          {show ? (
            <>
              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              <path d="m3 3 18 18" />
            </>
          ) : (
            <circle cx="12" cy="12" r="3" />
          )}
        </svg>
      </button>
    </div>
  );
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold text-red-800" role="alert" aria-live="assertive">
      {children}
    </div>
  );
}

export function NoticeBox({ children }) {
  if (!children) return null;
  return (
    <div className="mb-4 rounded-lg border border-gold bg-sand px-4 py-3 text-sm font-bold" role="status" aria-live="polite">
      {children}
    </div>
  );
}
