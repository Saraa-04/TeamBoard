import { useState } from "react";
import { useAuth } from "../context/hooks";
import { DEMO_ACCOUNT, SHOW_DEMO } from "../config";
import Icon from "./ui/Icon";

// Mirrors the server-side rules so people get instant feedback
function validate({ name, email, password }, isRegister) {
  const errors = {};

  if (isRegister) {
    const trimmed = name.trim();
    if (trimmed.length < 2) errors.name = "Name must be at least 2 characters.";
    else if (trimmed.length > 50) errors.name = "Name must be 50 characters or fewer.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (isRegister) {
    if (password.length < 8) errors.password = "Use at least 8 characters.";
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = "Include at least one letter and one number.";
    }
  } else if (!password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

const FEATURES = [
  "Real-time boards: changes appear for everyone instantly",
  "Role-based access for owners, editors and viewers",
  "Comments, file attachments and due dates on every task"
];

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const errors = validate(form, isRegister);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setLoading(true);
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password
      };
      if (isRegister) await signUp(payload);
      else await signIn({ email: payload.email, password: payload.password });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const useDemo = async () => {
    setForm((current) => ({ ...current, ...DEMO_ACCOUNT }));
    setIsRegister(false);
    setError("");
    try {
      setLoading(true);
      await signIn(DEMO_ACCOUNT);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegister((current) => !current);
    setError("");
    setFieldErrors({});
  };

  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="brand-mark">
          <span className="brand-logo">
            <Icon name="logo" size={20} />
          </span>
          TeamBoard
        </div>

        <h1>Plan work together, in real time.</h1>
        <p>A collaborative Kanban board for small teams that want to stay in sync.</p>

        <ul>
          {FEATURES.map((feature) => (
            <li key={feature}>
              <Icon name="check" size={18} />
              {feature}
            </li>
          ))}
        </ul>
      </aside>

      <main className="auth-panel">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="muted">
            {isRegister ? "It takes less than a minute." : "Sign in to open your boards."}
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              <Icon name="alert" size={18} />
              {error}
            </div>
          )}

          {isRegister && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                autoComplete="name"
                value={form.name}
                onChange={set("name")}
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                placeholder="Ayesha Khan"
              />
              {fieldErrors.name && <span id="name-error" className="field-error">{fieldErrors.name}</span>}
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              placeholder="you@example.com"
            />
            {fieldErrors.email && <span id="email-error" className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="input-with-action">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={form.password}
                onChange={set("password")}
                aria-invalid={!!fieldErrors.password}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                placeholder={isRegister ? "At least 8 characters" : "Your password"}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
              </button>
            </div>
            {fieldErrors.password && <span id="password-error" className="field-error">{fieldErrors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>

          {SHOW_DEMO && !isRegister && (
            <button type="button" className="btn btn-ghost btn-block" onClick={useDemo} disabled={loading}>
              Try the demo account
            </button>
          )}

          <p className="auth-switch">
            {isRegister ? "Already have an account?" : "New to TeamBoard?"}{" "}
            <button type="button" className="link-btn" onClick={switchMode}>
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
