export type UserRole =
  | 'CAMPUS_MEMBER'
  | 'PARKING_ADMINISTRATOR'
  | 'SECURITY_OFFICER'
  | 'SYSTEM_ADMINISTRATOR'
  | 'UNIVERSITY_MANAGEMENT';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  isActive: boolean;
  banned?: boolean;
}

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 404 | 409,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class AuthorizationError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export function requireActiveUser(user: AuthenticatedUser): void {
  if (!user.isActive || user.banned) {
    throw new AuthorizationError(
      'Inactive accounts cannot access protected resources.',
    );
  }
}

export function requireRole(
  user: AuthenticatedUser,
  allowedRoles: readonly UserRole[],
): void {
  requireActiveUser(user);
  if (!allowedRoles.includes(user.role)) {
    throw new AuthorizationError();
  }
}
