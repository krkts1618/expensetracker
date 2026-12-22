import { useId, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { validateLoginForm } from '../utils/validators';
import pennywiseLogo from '../assets/pennywise-logo.svg';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const emailId = useId();
  const passwordId = useId();

  const destination = location.state?.from?.pathname || '/dashboard';

  const handleChange = (field, nextValue) => {
    setServerError('');
    const updated = { ...values, [field]: nextValue };
    setValues(updated);
    if (touched[field]) {
      setErrors(validateLoginForm(updated));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateLoginForm(values));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setTouched({ email: true, password: true });

    const validationErrors = validateLoginForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-3">
            <img
              src={pennywiseLogo}
              alt="PennyWise logo"
              className="h-10 w-10 rounded-xl"
            />
            <div className="text-left">
              <span className="block text-lg font-semibold tracking-tight text-ink">
                PennyWise
              </span>
              <span className="block text-xs text-muted">Midnight Finance</span>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Sign in to your account
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Access your personal finance workspace securely.
            </p>
          </div>
        </div>

        {/* Login card */}
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-elevated">
          {serverError ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs sm:text-sm text-ink"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor={emailId} className="block text-xs font-medium text-muted mb-1.5">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="pointer-events-none absolute left-3.5 w-4 h-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  disabled={submitting}
                  value={values.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(touched.email && errors.email)}
                  aria-describedby={touched.email && errors.email ? `${emailId}-error` : undefined}
                  className={[
                    'w-full min-h-[44px] rounded-xl border bg-elevated/70 pl-10 pr-3.5 py-2 text-sm text-ink placeholder:text-muted/75 transition-colors focus:outline-none focus:ring-2',
                    touched.email && errors.email
                      ? 'border-danger focus:border-danger focus:ring-danger/30'
                      : 'border-line focus:border-brand focus:ring-brand/30',
                  ].join(' ')}
                />
              </div>
              {touched.email && errors.email ? (
                <p id={`${emailId}-error`} className="mt-1.5 text-xs text-danger">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={passwordId} className="block text-xs font-medium text-muted mb-1.5">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3.5 w-4 h-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id={passwordId}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={submitting}
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(touched.password && errors.password)}
                  aria-describedby={
                    touched.password && errors.password ? `${passwordId}-error` : undefined
                  }
                  className={[
                    'w-full min-h-[44px] rounded-xl border bg-elevated/70 pl-10 pr-11 py-2 text-sm text-ink placeholder:text-muted/75 transition-colors focus:outline-none focus:ring-2',
                    touched.password && errors.password
                      ? 'border-danger focus:border-danger focus:ring-danger/30'
                      : 'border-line focus:border-brand focus:ring-brand/30',
                  ].join(' ')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {touched.password && errors.password ? (
                <p id={`${passwordId}-error`} className="mt-1.5 text-xs text-danger">
                  {errors.password}
                </p>
              ) : null}
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                disabled={submitting}
                rightIcon={ArrowRight}
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-line pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
            <span>New to PennyWise?</span>
            <Link
              to="/register"
              className="font-medium text-cyan hover:text-cyan/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-md px-1 py-0.5"
            >
              Create an account
            </Link>
          </div>
        </section>

        <div className="flex items-center justify-center gap-2 text-xs text-muted">
          <ShieldCheck className="w-4 h-4 text-brand" aria-hidden="true" />
          <span>Protected by bcrypt password hashing & signed JWT sessions</span>
          <Badge variant="outline">Phase 3</Badge>
        </div>
      </div>
    </div>
  );
}
