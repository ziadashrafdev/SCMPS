'use server';

import { auth } from '@scmps/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import type { AuthFormState, AuthMode } from './auth-form.types';
import { validateAuthForm } from './auth-validation';

export async function authenticateAction(
  mode: AuthMode,
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (mode !== 'login' && mode !== 'register') {
    return { fieldErrors: {}, formError: 'Unable to process this request.' };
  }

  const { name, email, password, universityId, fieldErrors } = validateAuthForm(
    mode,
    formData,
  );
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, formError: null };
  }

  const requestHeaders = await headers();

  try {
    if (mode === 'register') {
      await auth.api.signUpEmail({
        body: {
          name,
          email,
          password,
          ...(universityId ? { universityId } : {}),
        },
        headers: requestHeaders,
      });
    } else {
      await auth.api.signInEmail({
        body: { email, password },
        headers: requestHeaders,
      });
    }
  } catch (error) {
    const code = getAuthErrorCode(error);

    if (code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
      return {
        fieldErrors: { email: 'An account with this email already exists.' },
        formError: null,
      };
    }

    if (code === 'INVALID_EMAIL') {
      return {
        fieldErrors: { email: 'Enter a valid email address.' },
        formError: null,
      };
    }

    if (code === 'INVALID_EMAIL_OR_PASSWORD') {
      return {
        fieldErrors: {},
        formError: 'The email or password you entered is incorrect.',
      };
    }

    return {
      fieldErrors: {},
      formError:
        mode === 'register'
          ? "We couldn't create your account. Please try again in a moment."
          : "We couldn't sign you in. Please try again in a moment.",
    };
  }

  redirect('/dashboard');
}

function getAuthErrorCode(error: unknown) {
  if (!(error instanceof Error)) return undefined;

  const details = error as Error & {
    code?: unknown;
    body?: { code?: unknown };
  };

  if (typeof details.body?.code === 'string') return details.body.code;
  return typeof details.code === 'string' ? details.code : undefined;
}
