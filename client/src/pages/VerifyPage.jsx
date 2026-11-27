import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { authApi } from '../api/client.js';
import { homePathFor, useAuth } from '../auth/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { ErrorMessage, FormField } from '../components/FormField.jsx';
import Notice from '../components/Notice.jsx';

function secondsUntil(isoDate) {
  if (!isoDate) return 0;
  return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / 1000));
}

export default function VerifyPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const location = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendAt, setResendAt] = useState(location.state?.resendAvailableAt ?? null);
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(resendAt));

  // Countdown for the "Resend code" link. The server enforces the real wait.
  useEffect(() => {
    setSecondsLeft(secondsUntil(resendAt));
    const timer = setInterval(() => setSecondsLeft(secondsUntil(resendAt)), 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  async function handleVerify(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const { user } = await authApi.verify(email, code);
      setUser(user);
      // A newly verified student has no profile yet: go straight to creating it (NFR-01).
      navigate(user.role === 'student' ? '/profile' : homePathFor(user), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError('');
    setNotice('');
    try {
      const result = await authApi.resend(email);
      setResendAt(result.resendAvailableAt);
      setCode('');
      setNotice('A new code has been sent. The old code no longer works.');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!email) {
    return (
      <AuthLayout title="Verify your email">
        <p>
          Start from the <Link to="/register">registration page</Link>.
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        <>
          We sent a 6-digit code to <strong>{email}</strong>
        </>
      }
    >
      <form onSubmit={handleVerify} noValidate>
        <FormField
          id="code"
          label="Code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="code-input"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
          required
        />
        <ErrorMessage>{error}</ErrorMessage>
        <Notice>{notice}</Notice>
        <button type="submit" disabled={submitting || code.length !== 6}>
          {submitting ? 'Verifying…' : 'Verify'}
        </button>
      </form>

      <p className="muted auth-footer">
        Didn&apos;t get it?{' '}
        {secondsLeft > 0 ? (
          `Resend code in ${secondsLeft} s`
        ) : (
          <button type="button" className="link-button" onClick={handleResend}>
            Resend code
          </button>
        )}
      </p>
    </AuthLayout>
  );
}
