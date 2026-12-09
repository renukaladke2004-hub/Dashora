import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { customer, status, sessionError } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <main className="auth-page page-width"><div className="auth-message">Checking your account…</div></main>;
  }

  if (status === 'error') {
    return (
      <main className="auth-page page-width">
        <div className="auth-message auth-message-error" role="alert">
          <h1>We can’t check your account yet.</h1>
          <p>{sessionError}</p>
          <Link className="button button-dark" to="/signin">Try signing in</Link>
        </div>
      </main>
    );
  }

  if (!customer) return <Navigate to="/signin" replace state={{ from: location }} />;

  return children;
}
