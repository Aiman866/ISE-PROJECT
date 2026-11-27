import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { authApi } from '../api/client.js';
import AuthLayout from '../components/AuthLayout.jsx';
import { ErrorMessage, FormField } from '../components/FormField.jsx';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await authApi.register(form.email, form.password);
      navigate(`/verify?email=${encodeURIComponent(result.email)}`, {
        state: { resendAvailableAt: result.resendAvailableAt },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="For COMSATS · FAST · NUST students">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="University email"
          type="email"
          autoComplete="email"
          placeholder="i22xxxx@isb.nu.edu.pk"
          value={form.email}
          onChange={update('email')}
          required
        />
        <FormField
          id="password"
          label="Password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          required
        />
        <FormField
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={update('confirm')}
          required
        />
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Sending code…' : 'Send code'}
        </button>
      </form>

      <p className="muted auth-footer">
        Already verified? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
