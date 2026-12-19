'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { authenticateAction } from './auth-actions';
import type { AuthField, AuthFormState, AuthMode } from './auth-form.types';
import AuthSahders from './auth-shaders';

type AuthFormProps = {
  mode: AuthMode;
};

const initialState: AuthFormState = { fieldErrors: {}, formError: null };

export function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === 'register';
  const [state, formAction, isPending] = useActionState(
    authenticateAction.bind(null, mode),
    initialState,
  );
  const [dismissedErrors, setDismissedErrors] = useState<AuthField[]>([]);
  const fieldErrors = { ...state.fieldErrors };
  dismissedErrors.forEach((field) => delete fieldErrors[field]);

  function clearFieldError(field: AuthField) {
    setDismissedErrors((current) =>
      current.includes(field) ? current : [...current, field],
    );
  }

  const accountLink = isRegister ? '/login' : '/register';

  return (
    <main className='flex min-h-svh items-center justify-center p-4 relative z-0 bg-linear-to-br from-background to-card'>
      <AuthSahders />
      <Card className='w-full max-w-md bg-card/50 backdrop-blur-3xl'>
        <CardHeader>
          <CardTitle>{isRegister ? 'Create an account' : 'Sign in'}</CardTitle>
          <CardDescription>
            {isRegister
              ? 'Enter your details to create a university parking management account.'
              : 'Enter your email and password to continue.'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            action={formAction}
            className='space-y-4'
            noValidate
            onSubmit={() => setDismissedErrors([])}
          >
            {isRegister && (
              <Field data-invalid={Boolean(fieldErrors.name)}>
                <FieldLabel htmlFor='name'>Full name</FieldLabel>
                <Input
                  id='name'
                  name='name'
                  autoComplete='name'
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                  onChange={() => clearFieldError('name')}
                />
                <FieldError id='name-error'>{fieldErrors.name}</FieldError>
              </Field>
            )}

            {isRegister && (
              <Field>
                <FieldLabel htmlFor='universityId'>
                  University ID <span className='text-muted-foreground'>(optional)</span>
                </FieldLabel>
                <Input
                  id='universityId'
                  name='universityId'
                  autoComplete='off'
                  disabled={isPending}
                />
              </Field>
            )}

            <Field data-invalid={Boolean(fieldErrors.email)}>
              <FieldLabel htmlFor='email'>Email address</FieldLabel>
              <Input
                id='email'
                name='email'
                type='email'
                autoComplete='email'
                disabled={isPending}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                onChange={() => clearFieldError('email')}
              />
              <FieldError id='email-error'>{fieldErrors.email}</FieldError>
            </Field>

            <Field data-invalid={Boolean(fieldErrors.password)}>
              <FieldLabel htmlFor='password'>Password</FieldLabel>
              <Input
                id='password'
                name='password'
                type='password'
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                disabled={isPending}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'password-error' : undefined
                }
                onChange={() => clearFieldError('password')}
              />
              <FieldError id='password-error'>
                {fieldErrors.password}
              </FieldError>
            </Field>

            {isRegister && (
              <Field data-invalid={Boolean(fieldErrors.confirmPassword)}>
                <FieldLabel htmlFor='confirmPassword'>
                  Confirm password
                </FieldLabel>
                <Input
                  id='confirmPassword'
                  name='confirmPassword'
                  type='password'
                  autoComplete='new-password'
                  disabled={isPending}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? 'confirm-password-error'
                      : undefined
                  }
                  onChange={() => clearFieldError('confirmPassword')}
                />
                <FieldError id='confirm-password-error'>
                  {fieldErrors.confirmPassword}
                </FieldError>
              </Field>
            )}

            <FieldError>
              {dismissedErrors.length > 0 ? null : state.formError}
            </FieldError>

            <Button className='w-full' type='submit' disabled={isPending}>
              {isPending
                ? 'Please wait...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className='justify-center gap-1'>
          <span>{isRegister ? 'Already have an account?' : 'New here?'}</span>
          <Link
            className={buttonVariants({ variant: 'link' })}
            href={accountLink}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
