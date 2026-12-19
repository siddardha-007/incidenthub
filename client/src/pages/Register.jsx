import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormFields';
import { useAuth } from '../context/useAuth';
import { EMAIL_PATTERN } from '../utils/constants';
import { getErrorMessage, getFieldErrors } from '../utils/formatters';

export default function Register() {
  const { register } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // Mirrors the backend rules: name 2-80 chars, valid email, password 8-72 chars.
  function validate() {
    const found = {};
    const name = values.name.trim();
    if (name.length < 2) found.name = 'Name must be at least 2 characters';
    else if (name.length > 80) found.name = 'Name must be 80 characters or fewer';
    if (!EMAIL_PATTERN.test(values.email.trim())) found.email = 'Enter a valid email address';
    if (values.password.length < 8) found.password = 'Password must be at least 8 characters';
    else if (values.password.length > 72) found.password = 'Password must be 72 characters or fewer';
    if (values.confirmPassword !== values.password) found.confirmPassword = 'Passwords do not match';
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError('');
    try {
      // confirmPassword is a frontend-only field and is not sent to the backend.
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      toast.success('Account created');
      // The backend returns a token on register, so the user is logged in and GuestRoute redirects.
    } catch (error) {
      setFormError(getErrorMessage(error)); // includes "Email is already registered"
      setErrors(getFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  }

  const toggle = (
    <button
      type="button"
      onClick={() => setShowPassword((visible) => !visible)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      className="rounded p-1.5 text-muted hover:text-ink"
    >
      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
    </button>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking and resolving incidents."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </p>
        )}
        <Input id="name" label="Name" autoComplete="name" value={values.name} onChange={handleChange('name')} error={errors.name} />
        <Input
          id="email"
          type="email"
          label="Email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange('email')}
          error={errors.email}
          placeholder="you@company.com"
        />
        <Input
          id="password"
          type={showPassword ? 'text' : 'password'}
          label="Password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={handleChange('password')}
          error={errors.password}
          endAdornment={toggle}
        />
        <Input
          id="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          label="Confirm password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange('confirmPassword')}
          error={errors.confirmPassword}
        />
        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}