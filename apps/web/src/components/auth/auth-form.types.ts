export type AuthMode = 'login' | 'register';
export type AuthField = 'name' | 'email' | 'password' | 'confirmPassword';
export type AuthFieldErrors = Partial<Record<AuthField, string>>;

export type AuthFormState = {
  fieldErrors: AuthFieldErrors;
  formError: string | null;
};
