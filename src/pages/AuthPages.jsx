import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function AuthLayout({ children, eyebrow, title, description, footer }) {
  return (
    <main className="auth-page page-width">
      <section className="auth-panel">
        <div className="auth-art">
          <Logo light />
          <div className="auth-art-copy">
            <span className="auth-art-symbol">✳</span>
            <span className="eyebrow">FRESHNESS MEETS SPEED</span>
            <h2>Your everyday,<br /><em>a little easier.</em></h2>
            <p>A familiar hello makes every Dashora dash feel closer to home.</p>
          </div>
          <span className="auth-art-foot">MADE FOR YOUR EVERYDAY · DASHORA</span>
          <span className="auth-art-orbit" />
        </div>
        <div className="auth-form-side">
          <div className="auth-form-heading">
            <span className="eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
          <div className="auth-switch">{footer}</div>
          <p className="auth-privacy-note"><LockKeyhole size={13} /> Your account details are stored securely on this device’s local app server.</p>
        </div>
      </section>
    </main>
  );
}

function PasswordInput({ label = 'Password', name = 'password', autoComplete, minLength = 12 }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="auth-field">
      <span>{label}</span>
      <span className="auth-input-wrap">
        <LockKeyhole size={16} />
        <input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} maxLength={128} required />
        <button type="button" className="password-visibility" onClick={() => setVisible((shown) => !shown)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </label>
  );
}

function destinationFrom(location) {
  const from = location.state?.from;
  if (!from || !from.pathname?.startsWith('/') || from.pathname.startsWith('//')) return '/account';
  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
}

export function SignIn() {
  const { customer, status, signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') return <main className="auth-page page-width"><div className="auth-message">Checking your account…</div></main>;
  if (customer) return <Navigate to="/account" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await signIn({ email: form.get('email'), password: form.get('password') });
      navigate(destinationFrom(location), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Good to see you."
      description="Sign in to pick up right where you left off."
      footer={<>New around here? <Link to="/register">Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><Mail size={16} /><input type="email" name="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></span></label>
        <PasswordInput autoComplete="current-password" />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Signing you in…' : 'Sign in'} <span>→</span></button>
      </form>
    </AuthLayout>
  );
}

export function Register() {
  const { customer, status, register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') return <main className="auth-page page-width"><div className="auth-message">Checking your account…</div></main>;
  if (customer) return <Navigate to="/account" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    if (form.get('password') !== form.get('confirmPassword')) {
      setError('Those passwords don’t match yet.');
      setSubmitting(false);
      return;
    }
    try {
      await register({
        name: form.get('name'),
        email: form.get('email'),
        phone: form.get('phone'),
        address: form.get('address'),
        password: form.get('password'),
      });
      navigate('/account', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="A GOOD THING STARTS HERE"
      title="Make yourself at home."
      description="Create an account for a more personal Dashora experience."
      footer={<>Already have an account? <Link to="/signin">Sign in</Link></>}
    >
      <form className="auth-form auth-form-register" onSubmit={handleSubmit}>
        <label className="auth-field"><span>Your name</span><span className="auth-input-wrap"><UserRound size={16} /><input type="text" name="name" autoComplete="name" minLength={2} maxLength={70} placeholder="e.g. Aanya Mehta" required /></span></label>
        <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><Mail size={16} /><input type="email" name="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></span></label>
        <label className="auth-field"><span>Mobile number</span><span className="auth-input-wrap"><span className="phone-prefix">+91</span><input type="tel" name="phone" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" placeholder="10-digit number" required /></span></label>
        <label className="auth-field"><span>Delivery address <small>Optional</small></span><span className="auth-input-wrap auth-textarea-wrap"><input type="text" name="address" autoComplete="street-address" maxLength={250} placeholder="Flat, street, landmark" /></span></label>
        <PasswordInput label="Create a password" name="password" autoComplete="new-password" />
        <PasswordInput label="Confirm password" name="confirmPassword" autoComplete="new-password" />
        <p className="auth-password-hint">Use at least 12 characters.</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating your account…' : 'Create my account'} <span>→</span></button>
      </form>
    </AuthLayout>
  );
}
