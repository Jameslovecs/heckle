import { useState } from "react";
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { COMPANIES, companyById } from "./catalog";
import { Dialog, CompanyMark } from "./ui";
import { connectGuestPosts, hasGuestSession } from "./client";
import {
  authMessage,
  checkVerification,
  finishSignIn,
  logOut,
  passwordReset,
  refreshAccount,
  saveCompany,
  sendVerification,
  signInEmail,
  signInGoogle,
  useAccount,
} from "./auth";

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.02 46.98 31.87 46.98 24.55Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.98-6.19A23.87 23.87 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}
export function CompanyPicker({
  value,
  onChange,
  required = false,
}: {
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <label className="company-picker">
      Your company
      <select
        aria-label="Your company"
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled>
          Choose your company
        </option>
        {COMPANIES.filter((c) => c.id !== "everywhere").map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
        <option value="everywhere">Prefer not to say / between jobs</option>
      </select>
      <span className="field-help">
        Your choice stays private and helps you find your board. No work email
        or employee verification.
      </span>
    </label>
  );
}
export function AuthDialog({
  initialMode,
  onClose,
  onDone,
}: {
  initialMode: "signup" | "login";
  onClose: () => void;
  onDone: () => void;
}) {
  const account = useAccount();
  const [mode, setMode] = useState<"signup" | "login" | "reset">(initialMode);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [company, setCompany] = useState("");
  const [show, setShow] = useState(false),
    [connect, setConnect] = useState(false),
    [busy, setBusy] = useState("");
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [authenticated, setAuthenticated] = useState(false);
  const [guestAvailable] = useState(hasGuestSession);
  const title =
    mode === "reset"
      ? "Forgot your password?"
      : mode === "signup"
        ? "Join the break room."
        : "Good to have you back.";
  async function complete() {
    await finishSignIn(connect, company || undefined);
    onDone();
  }
  async function run(kind: "email" | "google" | "finish") {
    if (busy) return;
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      if (kind === "finish") {
        await complete();
        return;
      }
      if (mode === "reset" && kind === "email") {
        await passwordReset(email);
        setNotice(
          "If an account uses that email, a reset link is on its way. Check your inbox and spam folder.",
        );
        return;
      }
      if (kind === "google") await signInGoogle();
      else await signInEmail(email, password, mode === "signup");
      setAuthenticated(true);
      setPassword("");
      await complete();
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy("");
    }
  }
  function switchMode(next: typeof mode) {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
  }
  return (
    <Dialog
      title={title}
      onClose={() => {
        if (!busy || busy === "google") onClose();
      }}
    >
      <div className="auth-content">
        <p className="auth-intro">
          One account. Every device. Still anonymous to everyone in the room.
        </p>
        {!account.ready ? (
          <p role="status">Getting sign-in ready…</p>
        ) : !account.configured ? (
          <p className="error" role="alert">
            {account.error ||
              "Account sign-in is being set up. You can still browse and post as a guest."}
          </p>
        ) : authenticated ? (
          <>
            <p>You’re signed in. Let’s finish connecting your account.</p>
            <button
              className="primary auth-full"
              disabled={!!busy}
              onClick={() => void run("finish")}
            >
              {busy ? "Finishing…" : "Retry setup"}
            </button>
            <button className="text-button" disabled={!!busy} onClick={onDone}>
              Continue without connecting guest posts
            </button>
          </>
        ) : (
          <>
            {mode !== "reset" && (
              <>
                <button
                  className="google-button"
                  disabled={!!busy}
                  onClick={() => void run("google")}
                >
                  <GoogleMark />
                  {busy === "google"
                    ? "Opening Google…"
                    : "Continue with Google"}
                </button>
                {busy === "google" && (
                  <p className="field-help" role="status">
                    Finish in the Google window. If it doesn’t open, close this
                    dialog and use email, or open Heckle in Chrome or Safari.
                  </p>
                )}
                <div className="auth-divider">
                  <span>or use your email</span>
                </div>
              </>
            )}
            <form
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run("email");
              }}
            >
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  placeholder="you@example.com"
                  disabled={!!busy}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              {mode !== "reset" && (
                <label>
                  Password
                  <div className="password-field">
                    <input
                      aria-label="Password"
                      type={show ? "text" : "password"}
                      name="password"
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      required
                      minLength={mode === "signup" ? 10 : 1}
                      maxLength={128}
                      value={password}
                      placeholder={
                        mode === "signup"
                          ? "At least 10 characters"
                          : "Your password"
                      }
                      disabled={!!busy}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={show ? "Hide password" : "Show password"}
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>
              )}
              {mode === "signup" && (
                <CompanyPicker value={company} onChange={setCompany} required />
              )}
              {mode === "login" && (
                <button
                  className="text-button auth-forgot"
                  type="button"
                  onClick={() => switchMode("reset")}
                >
                  Forgot password?
                </button>
              )}
              {mode !== "reset" && guestAvailable && (
                <label className="claim-choice">
                  <input
                    type="checkbox"
                    checked={connect}
                    disabled={!!busy}
                    onChange={(e) => setConnect(e.target.checked)}
                  />
                  <span>
                    Connect posts from this browser
                    <small>
                      Move this browser’s guest posts, replies, votes and
                      reactions into your account. Only select this on your own
                      device.
                    </small>
                  </span>
                </label>
              )}
              <button className="primary auth-full" disabled={!!busy}>
                {busy === "email"
                  ? "One moment…"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "reset"
                      ? "Send reset link"
                      : "Log in"}
              </button>
            </form>
            <div className="auth-switch">
              {mode === "signup"
                ? "Already part of the room?"
                : mode === "login"
                  ? "New around here?"
                  : "Remembered it?"}{" "}
              <button
                className="text-button"
                disabled={!!busy}
                onClick={() =>
                  switchMode(mode === "login" ? "signup" : "login")
                }
              >
                {mode === "login" ? "Sign up" : "Log in"}
              </button>
            </div>
          </>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="auth-notice" role="status">
            {notice}
          </p>
        )}
        <p className="auth-privacy">
          <LockKeyhole size={16} /> Your email, Google name and profile photo
          never appear on posts. Google/Firebase handles sign-in.
        </p>
      </div>
    </Dialog>
  );
}
export function AccountDialog({
  onClose,
  onBoard,
  onChanged,
}: {
  onClose: () => void;
  onBoard: (company: string) => void;
  onChanged: () => void;
}) {
  const account = useAccount();
  const [company, setCompany] = useState(account.profile?.company || "");
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [guestAvailable, setGuestAvailable] = useState(hasGuestSession);
  const [claim, setClaim] = useState(false);
  async function run(
    name: string,
    task: () => Promise<unknown>,
    message: string,
  ) {
    if (busy) return;
    setBusy(name);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(message);
      onChanged();
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy("");
    }
  }
  if (!account.user) return null;
  const user = account.user,
    selected = company || account.profile?.company || "";
  return (
    <Dialog
      title={account.profile?.company ? "Your account" : "Find your people."}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="auth-content account-content">
        <div className="private-profile">
          <span className="anon-dot">?</span>
          <div>
            <b>Off the record. On every device.</b>
            <span>{user.email}</span>
            <small>Only you can see this email.</small>
          </div>
        </div>
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              "company",
              () => saveCompany(selected),
              "Company saved. Your board is one tap away.",
            );
          }}
        >
          <CompanyPicker value={selected} onChange={setCompany} required />
          <button
            className="primary auth-full"
            disabled={
              !!busy || !selected || selected === account.profile?.company
            }
          >
            {busy === "company" ? "Saving…" : "Save company"}
          </button>
        </form>
        {account.profile?.company &&
          account.profile.company !== "everywhere" && (
            <button
              className="company-account-link"
              onClick={() => onBoard(account.profile!.company!)}
            >
              <CompanyMark id={account.profile.company} small />
              <span>
                Open {companyById(account.profile.company).name}’s board
              </span>
              <Building2 size={18} />
            </button>
          )}
        <section className="account-section">
          <h3>
            <ShieldCheck size={18} /> Your sign-in
          </h3>
          <p>
            {user.providerData.some((p) => p.providerId === "google.com")
              ? "Google account connected."
              : "Email and password."}{" "}
            {user.emailVerified ? "Email verified." : "Email not verified yet."}
          </p>
          {!user.emailVerified && (
            <div className="inline-actions">
              <button
                className="secondary"
                disabled={!!busy}
                onClick={() =>
                  void run(
                    "verify",
                    sendVerification,
                    "Verification email sent. Check your inbox and spam folder.",
                  )
                }
              >
                <Mail size={16} /> Verify email
              </button>
              <button
                className="text-button"
                disabled={!!busy}
                onClick={() =>
                  void run(
                    "check",
                    async () => {
                      if (!(await checkVerification()))
                        throw new Error(
                          "Not verified yet. Open the link in your verification email first.",
                        );
                    },
                    "Your email is verified.",
                  )
                }
              >
                I’ve verified it
              </button>
            </div>
          )}
          {user.providerData.some((p) => p.providerId === "password") && (
            <button
              className="text-button"
              disabled={!!busy}
              onClick={() =>
                void run(
                  "reset",
                  () => passwordReset(user.email!),
                  "Password reset link sent. Check your inbox and spam folder.",
                )
              }
            >
              Send password reset email
            </button>
          )}
        </section>
        {guestAvailable && (
          <section className="account-section">
            <h3>Bring your guest posts along</h3>
            <p>
              Connect this browser’s existing posts, replies, reactions and
              votes. Their nicknames stay the same.
            </p>
            <label className="claim-choice">
              <input
                type="checkbox"
                checked={claim}
                onChange={(e) => setClaim(e.target.checked)}
              />
              <span>These guest posts are mine.</span>
            </label>
            <button
              className="secondary"
              disabled={!!busy || !claim}
              onClick={() =>
                void run(
                  "claim",
                  async () => {
                    await connectGuestPosts();
                    setGuestAvailable(false);
                    await refreshAccount();
                  },
                  "Your guest posts are now connected to this account.",
                )
              }
            >
              {busy === "claim" ? "Connecting…" : "Connect guest posts"}
            </button>
          </section>
        )}
        {(error || account.error) && (
          <p className="error" role="alert">
            {error || account.error}
          </p>
        )}
        {notice && (
          <p className="auth-notice" role="status">
            <Check size={17} />
            {notice}
          </p>
        )}
        <p className="auth-privacy">
          <LockKeyhole size={16} /> Your company choice is private and
          self-reported. Company boards and posts are public. Saved posts and
          drafts stay on this browser.
        </p>
        <button
          className="secondary auth-full"
          disabled={!!busy}
          onClick={() =>
            void run(
              "logout",
              async () => {
                await logOut();
                onClose();
              },
              "",
            )
          }
        >
          <LogOut size={17} />
          {busy === "logout" ? "Signing out…" : "Log out"}
        </button>
      </div>
    </Dialog>
  );
}
