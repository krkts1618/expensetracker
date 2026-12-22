import { useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  evaluatePasswordStrength,
  validateRegisterForm,
} from '../utils/validators';
import pennywiseLogo from '../assets/pennywise-logo.svg';
import Button from '../components/common/Button';
import ProgressBar from '../components/common/ProgressBar';

const PASSWORD_RULES = [
  { key: 'minLength', label: 'At least 8 characters' },
  { key: 'hasUpper', label: 'Uppercase letter (A-Z)' },
  { key: 'hasLower', label: 'Lowercase letter (a-z)' },
  { key: 'hasNumber', label: 'Number (0-9)' },
  { key: 'hasSpecial', label: 'Special character (!@#$...)' },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();

  const strength = useMemo(
    () => evaluatePasswordStrength(values.password),
    [values.password]
  );

  const strengthVariant =
    strength.score <= 2
      ? 'danger'
      : strength.score === 3
        ? 'warning'
        : strength.score === 4
          ? 'secondary'
          : 'success';

  const handleChange = (field, nextValue) => {
    setServerError('');
    const updated = { ...values, [field]: nextValue };
    setValues(updated);
    if (touched[field] || (field === 'password' && touched.confirmPassword)) {
      setErrors(validateRegisterForm(updated));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateRegisterForm(values));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    const validationErrors = validateRegisterForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const apiFieldMessage = err.errors?.[0]?.message;
      setServerError(
        apiFieldMessage || err.message || 'Unable to create account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'w-full min-h-[44px] rounded-xl border bg-elevated/70 pl-10 py-2 text-sm text-ink placeholder:text-muted/75 transition-colors focus:outline-none focus:ring-2';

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
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Set up a secure personal finance workspace in seconds.
            </p>
          </div>
        </div>

        {/* Registration card */}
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
            {/* Full Name */}
            <div>
              <label htmlFor={nameId} className="block text-xs font-medium text-muted mb-1.5">
                Full Name
              </label>
              <div className="relative flex items-center">
                <User
                  className="pointer-events-none absolute left-3.5 w-4 h-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id={nameId}
                  type="text"
                  autoComplete="name"
                  disabled={submitting}
                  value={values.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  onBlur={() => handleBlur('name')}
                  placeholder="Alex Morgan"
                  aria-invalid={Boolean(touched.name && errors.name)}
                  aria-describedby={touched.name && errors.name ? `${nameId}-error` : undefined}
                  className={[
                    inputBase,
                    'pr-3.5',
                    touched.name && errors.name
                      ? 'border-danger focus:border-danger focus:ring-danger/30'
                      : 'border-line focus:border-brand focus:ring-brand/30',
                  ].join(' ')}
                />
              </div>
              {touched.name && errors.name ? (
                <p id={`${nameId}-error`} className="mt-1.5 text-xs text-danger">
                  {errors.name}
                </p>
              ) : null}
            </div>

            {/* Email */}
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
                    inputBase,
                    'pr-3.5',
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

            {/* Password */}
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
                  autoComplete="new-password"
                  disabled={submitting}
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="Create a strong password"
                  aria-invalid={Boolean(touched.password && errors.password)}
                  aria-describedby={
                    touched.password && errors.password ? `${passwordId}-error` : undefined
                  }
                  className={[
                    inputBase,
                    'pr-11',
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

              {/* Password Strength Guidance */}
              <div className="mt-3 rounded-xl border border-line bg-elevated/40 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Password strength</span>
                  <span className="font-medium text-ink">
                    {values.password ? strength.label : 'Required'}
                  </span>
                </div>
                <ProgressBar
                  value={strength.score}
                  max={strength.maxScore}
                  size="sm"
                  variant={values.password ? strengthVariant : 'muted'}
                  ariaLabel="Password strength meter"
                />
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = strength.checks[rule.key];
                    return (
                      <li
                        key={rule.key}
                        className={[
                          'flex items-center gap-1.5 text-[11px]',
                          passed ? 'text-success' : 'text-muted',
                        ].join(' ')}
                      >
                        <Check
                          className={['w-3 h-3 shrink-0', passed ? 'opacity-100' : 'opacity-40'].join(' ')}
                          aria-hidden="true"
                        />
                        <span>{rule.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor={confirmId} className="block text-xs font-medium text-muted mb-1.5">
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3.5 w-4 h-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id={confirmId}
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  disabled={submitting}
                  value={values.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(touched.confirmPassword && errors.confirmPassword)}
                  aria-describedby={
                    touched.confirmPassword && errors.confirmPassword
                      ? `${confirmId}-error`
                      : undefined
                  }
                  className={[
                    inputBase,
                    'pr-11',
                    touched.confirmPassword && errors.confirmPassword
                      ? 'border-danger focus:border-danger focus:ring-danger/30'
                      : 'border-line focus:border-brand focus:ring-brand/30',
                  ].join(' ')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                  className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword ? (
                <p id={`${confirmId}-error`} className="mt-1.5 text-xs text-danger">
                  {errors.confirmPassword}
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
                {submitting ? 'Creating account...' : 'Create Account'}
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-line pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="font-medium text-cyan hover:text-cyan/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 rounded-md px-1 py-0.5"
            >
              Sign in instead
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
