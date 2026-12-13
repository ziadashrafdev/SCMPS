import type { AuthFieldErrors, AuthMode } from './auth-form.types';

export function validateAuthForm(mode: AuthMode, formData: FormData) {
  const isRegister = mode === 'register';
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  const universityId = String(formData.get('universityId') ?? '').trim();
  const fieldErrors: AuthFieldErrors = {};

  if (isRegister && !name) {
    fieldErrors.name = 'Enter your full name.';
  }

  if (!email) {
    fieldErrors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = 'Enter a valid email address.';
  }

  if (!password) {
    fieldErrors.password = 'Enter your password.';
  } else if (password.length < 8) {
    fieldErrors.password = 'Password must be at least 8 characters.';
  }

  if (isRegister && !confirmPassword) {
    fieldErrors.confirmPassword = 'Confirm your password.';
  } else if (isRegister && password !== confirmPassword) {
    fieldErrors.confirmPassword = 'Passwords do not match.';
  }

  return { name, email, password, universityId, fieldErrors };
}
