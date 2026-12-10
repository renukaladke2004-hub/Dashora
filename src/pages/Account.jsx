import { useEffect, useState } from 'react';
import { ArrowLeft, Check, KeyRound, LogOut, MapPin, ShieldCheck, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Account() {
  const { customer, signOut, updateProfile, changePassword } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: customer.name, phone: customer.phone, address: customer.address });
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    setProfile({ name: customer.name, phone: customer.phone, address: customer.address });
  }, [customer]);

  async function saveProfile(event) {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setIsSavingProfile(true);
    const form = new FormData(event.currentTarget);
    try {
      const updated = await updateProfile({
        name: form.get('name'),
        phone: form.get('phone'),
        address: form.get('address'),
      });
      setProfile({ name: updated.name, phone: updated.phone, address: updated.address });
      setProfileMessage('Your profile is up to date.');
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    setIsChangingPassword(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await changePassword({
        currentPassword: form.get('currentPassword'),
        newPassword: form.get('newPassword'),
      });
      formElement.reset();
      setPasswordMessage('Password updated. Other active sessions have been signed out.');
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setIsChangingPassword(false);
    }
  }

  async function handleSignOut() {
    setProfileError('');
    setIsSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch (error) {
      setProfileError(error.message);
      setIsSigningOut(false);
    }
  }

  return (
    <main className="account-page page-width">
      <div className="account-top"><Logo /><Link to="/" className="back-link"><ArrowLeft size={15} /> Back to shopping</Link></div>
      <section className="account-welcome"><div className="account-avatar">{customer.name.charAt(0).toUpperCase()}</div><div><span className="eyebrow">YOUR DASHORA ACCOUNT</span><h1>Hello, {customer.name.split(' ')[0]}.</h1><p>Your details, all in one place.</p></div><button className="account-signout" type="button" onClick={handleSignOut} disabled={isSigningOut}><LogOut size={15} />{isSigningOut ? 'Signing out…' : 'Sign out'}</button></section>
      {profileError && <p className="auth-error account-global-error" role="alert">{profileError}</p>}
      <div className="account-grid">
        <section className="account-card">
          <div className="account-card-heading"><span className="account-section-icon"><UserRound size={18} /></span><div><h2>Personal details</h2><p>Keep your account up to date.</p></div></div>
          <form className="account-form" onSubmit={saveProfile}>
            <label className="auth-field"><span>Full name</span><span className="auth-input-wrap"><UserRound size={16} /><input name="name" autoComplete="name" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} minLength={2} maxLength={70} required /></span></label>
            <label className="auth-field"><span>Email address</span><span className="auth-input-wrap"><span className="email-readonly-icon">@</span><input value={customer.email} readOnly aria-describedby="email-note" /></span><small className="field-note" id="email-note">Email address can’t be changed here.</small></label>
            <label className="auth-field"><span>Mobile number</span><span className="auth-input-wrap"><span className="phone-prefix">+91</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" required /></span></label>
            <label className="auth-field"><span>Delivery address</span><span className="auth-input-wrap auth-textarea-wrap"><MapPin size={16} /><input name="address" autoComplete="street-address" value={profile.address} onChange={(event) => setProfile({ ...profile, address: event.target.value })} maxLength={250} placeholder="Flat, street, landmark" /></span></label>
            {profileError && <p className="auth-error" role="alert">{profileError}</p>}
            {profileMessage && <p className="auth-success" role="status"><Check size={14} />{profileMessage}</p>}
            <button className="button button-dark account-save" type="submit" disabled={isSavingProfile}>{isSavingProfile ? 'Saving details…' : 'Save changes'} <span>→</span></button>
          </form>
        </section>
        <div className="account-side">
          <section className="account-card">
            <div className="account-card-heading"><span className="account-section-icon account-key-icon"><KeyRound size={18} /></span><div><h2>Change password</h2><p>Use a fresh, hard-to-guess password.</p></div></div>
            <form className="account-form" onSubmit={savePassword}>
              <label className="auth-field"><span>Current password</span><span className="auth-input-wrap"><KeyRound size={15} /><input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required /></span></label>
              <label className="auth-field"><span>New password</span><span className="auth-input-wrap"><KeyRound size={15} /><input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></span></label>
              <small className="field-note">At least 12 characters. Changing it signs out other sessions.</small>
              {passwordError && <p className="auth-error" role="alert">{passwordError}</p>}
              {passwordMessage && <p className="auth-success" role="status"><Check size={14} />{passwordMessage}</p>}
              <button className="button button-dark account-save" type="submit" disabled={isChangingPassword}>{isChangingPassword ? 'Updating password…' : 'Update password'} <span>→</span></button>
            </form>
          </section>
          <div className="account-security-note"><ShieldCheck size={18} /><span><strong>Private by design</strong><small>Your password is never stored in plain text. Your sign-in session is kept in an HttpOnly cookie.</small></span></div>
          <div className="account-demo-note"><span className="eyebrow">DASHORA V1</span><p>Your shopping basket and demo orders are still saved in this browser.</p></div>
        </div>
      </div>
      <Link to="/" className="account-back-link"><ArrowLeft size={14} /> Continue browsing the good stuff</Link>
    </main>
  );
}
