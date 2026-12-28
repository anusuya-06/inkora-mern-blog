import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiAtSign, FiCheck, FiEye, FiEyeOff, FiLock, FiMail } from 'react-icons/fi';
import AuthShell from '../components/AuthShell';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../services/api';
import { LIMITS, USERNAME_REGEX, utf8ByteLength, validateRegister } from '../utils/validation';

export default function Register() {
  const { user, initializing, register } = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;
  const redirectTo = from ? `${from.pathname || '/'}${from.search || ''}${from.hash || ''}` : '/';

  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!initializing && user && !submitting) {
    return <Navigate to={redirectTo} replace />;
  }

  const username = form.username.trim();
  const rules = [
    {
      id: 'length',
      label: `${LIMITS.usernameMin}–${LIMITS.usernameMax} characters`,
      met: username.length >= LIMITS.usernameMin && username.length <= LIMITS.usernameMax,
    },
    { id: 'chars', label: 'Letters, numbers and underscores only', met: username.length > 0 && USERNAME_REGEX.test(username) },
    {
      id: 'password',
      label: `Password of ${LIMITS.passwordMin}+ characters`,
      met: form.password.length >= LIMITS.passwordMin && utf8ByteLength(form.password) <= LIMITS.passwordMaxBytes,
    },
    {
      id: 'match',
      label: 'Passwords match',
      met: form.password.length > 0 && form.confirmPassword.length > 0 && form.password === form.confirmPassword,
    },
  ];

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const clientErrors = validateRegister(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormError('');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setErrors({});
    try {
      const created = await register({
        username: username,
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(`Welcome to Inkora, ${created.username}!`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const apiError = getApiError(error, 'Unable to create your account right now. Please try again.');
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
      } else if (apiError.status === 409) {
        const lower = apiError.message.toLowerCase();
        if (lower.includes('email')) setErrors({ email: apiError.message });
        else if (lower.includes('username')) setErrors({ username: apiError.message });
      }
      setFormError(apiError.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join the journal"
      title="Create your Inkora account"
      subtitle="A free account lets you publish stories, join the conversation and keep your writing in one calm place."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="link">
            Log in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-soft p-3.5 text-sm text-ink"
          >
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <p className="leading-snug">{formError}</p>
          </div>
        )}

        <div>
          <label htmlFor="register-username" className="label">
            Username
          </label>
          <div className="relative">
            <FiAtSign aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              value={form.username}
              onChange={(event) => updateField('username', event.target.value)}
              maxLength={LIMITS.usernameMax}
              placeholder="how you'll be credited"
              aria-invalid={errors.username ? 'true' : undefined}
              aria-describedby={errors.username ? 'register-username-error' : undefined}
              className={`input pl-10 ${errors.username ? 'input-error' : ''}`}
            />
          </div>
          {errors.username && (
            <p id="register-username-error" role="alert" className="field-error">
              <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {errors.username}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="register-email" className="label">
            Email address
          </label>
          <div className="relative">
            <FiMail aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="register-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              placeholder="you@example.com"
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              className={`input pl-10 ${errors.email ? 'input-error' : ''}`}
            />
          </div>
          {errors.email && (
            <p id="register-email-error" role="alert" className="field-error">
              <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {errors.email}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-password" className="label">
              Password
            </label>
            <div className="relative">
              <FiLock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => updateField('password', event.target.value)}
                placeholder="8+ characters"
                aria-invalid={errors.password ? 'true' : undefined}
                aria-describedby={errors.password ? 'register-password-error' : undefined}
                className={`input pl-10 pr-11 ${errors.password ? 'input-error' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showPassword ? <FiEyeOff aria-hidden="true" className="h-4 w-4" /> : <FiEye aria-hidden="true" className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p id="register-password-error" role="alert" className="field-error">
                <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {errors.password}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-confirm" className="label">
              Confirm password
            </label>
            <div className="relative">
              <FiLock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="register-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) => updateField('confirmPassword', event.target.value)}
                placeholder="Repeat password"
                aria-invalid={errors.confirmPassword ? 'true' : undefined}
                aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
                className={`input pl-10 ${errors.confirmPassword ? 'input-error' : ''}`}
              />
            </div>
            {errors.confirmPassword && (
              <p id="register-confirm-error" role="alert" className="field-error">
                <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {errors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <ul className="grid gap-2 rounded-lg border border-line bg-paper p-4 sm:grid-cols-2" aria-label="Account requirements">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-2 text-[13px]">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  rule.met ? 'border-accent bg-accent text-white' : 'border-line bg-surface text-transparent'
                }`}
                aria-hidden="true"
              >
                <FiCheck className="h-2.5 w-2.5" />
              </span>
              <span className={rule.met ? 'text-ink' : 'text-muted'}>{rule.label}</span>
              <span className="sr-only">{rule.met ? '(met)' : '(not met yet)'}</span>
            </li>
          ))}
        </ul>

        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          )}
          {submitting ? 'Creating your account…' : 'Create account'}
        </button>

        <p className="text-center text-xs leading-relaxed text-muted">
          By creating an account you agree to keep comments kind and only publish work that is yours to share.
        </p>
      </form>
    </AuthShell>
  );
}
