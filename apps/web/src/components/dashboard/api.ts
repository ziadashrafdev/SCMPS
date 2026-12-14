import type {
  ParkingSpace,
  ParkingZone,
  ParkingPermit,
  PermitRequest,
  PermitRequestWithDetails,
  PermitWithDetails,
  Gate,
  ManagedUser,
  UserProfile,
  UserRole,
  Vehicle,
  Violation,
  ViolationWithDetails,
} from './types';

export class ApiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (!baseUrl) {
    throw new ApiRequestError(
      'The API URL is not configured. Set NEXT_PUBLIC_API_URL and restart the web app.',
    );
  }

  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Network request failed.';
    throw new ApiRequestError(`Could not connect to the API: ${detail}`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError(
      response.ok
        ? 'The API returned an invalid response.'
        : `The API request failed (${response.status}).`,
    );
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `The API request failed (${response.status}).`;
    throw new ApiRequestError(message);
  }

  return payload as T;
}

function post<T>(path: string, body: unknown) {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export const dashboardApi = {
  getCurrentUser: () =>
    request<{ user: UserProfile }>('/me'),
  listUsers: () =>
    request<{ users: ManagedUser[] }>('/users'),
  updateUser: (userId: string, input: { role?: UserRole; isActive?: boolean }) =>
    request<{ user: ManagedUser }>(`/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteUser: (userId: string) =>
    request<{ success: true }>(`/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),
  listZones: () =>
    request<{ zones: ParkingZone[] }>('/zones'),
  listSpaces: (zoneId: string) =>
    request<{ spaces: ParkingSpace[] }>(`/zones/${zoneId}/spaces`),
  createZone: (input: {
    name: string;
    description?: string;
    capacity: number;
  }) => post<{ zone: ParkingZone }>('/zones', input),
  deleteZone: (zoneId: string) =>
    request<{ success: true }>(`/zones/${encodeURIComponent(zoneId)}`, {
      method: 'DELETE',
    }),
  createSpace: (zoneId: string, spaceNumber: string) =>
    post<{ space: ParkingSpace }>(`/zones/${encodeURIComponent(zoneId)}/spaces`, {
      spaceNumber,
    }),
  listGates: () =>
    request<{ gates: Gate[] }>('/gates'),
  createGate: (input: {
    name: string;
    location: string;
    zoneId: string;
  }) => post<{ gate: Gate }>('/gates', input),
  updateGateStatus: (gateId: string, status: Gate['status']) =>
    request<{ gate: Gate }>(`/gates/${encodeURIComponent(gateId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteGate: (gateId: string) =>
    request<{ success: true }>(`/gates/${encodeURIComponent(gateId)}`, {
      method: 'DELETE',
    }),
  listVehicles: () =>
    request<{ vehicles: Vehicle[] }>('/vehicles'),
  getVehicle: (vehicleId: string) =>
    request<{ vehicle: Vehicle }>(`/vehicles/${encodeURIComponent(vehicleId)}`),
  listPermits: () =>
    request<{ permits: PermitWithDetails[] }>('/permits'),
  listPermitRequests: () =>
    request<{ requests: PermitRequestWithDetails[] }>('/permit-requests'),
  listViolations: () =>
    request<{ violations: ViolationWithDetails[] }>('/violations'),
  createVehicle: (input: {
    plateNumber: string;
    make?: string;
    model?: string;
    color?: string;
  }) => post<{ vehicle: Vehicle }>('/vehicles', input),
  createPermitRequest: (input: { vehicleId: string }) =>
    post<{ request: PermitRequest }>('/permit-requests', input),
  createVisitorPermit: (input: {
    name: string;
    plateNumber: string;
    zoneId: string;
  }) => post<{ visitor: { id: string }; vehicle: Vehicle; permit: ParkingPermit }>(
    '/visitor-permits',
    input,
  ),
  createViolation: (input: {
    vehicleId: string;
    zoneId: string;
    violationType: string;
    description: string;
  }) => post<{ violation: Violation }>('/violations', input),
  approvePermitRequest: (requestId: string, expiryDate: string) =>
    post<{ request: PermitRequest; permit: ParkingPermit }>(
      `/permit-requests/${requestId}/approve`,
      { expiryDate },
    ),
  rejectPermitRequest: (requestId: string, rejectionReason: string) =>
    post<{ request: PermitRequest }>(
      `/permit-requests/${requestId}/reject`,
      { rejectionReason },
    ),
  confirmViolation: (violationId: string) =>
    post<{ violation: Violation; fine: { amount: string } | null }>(
      `/violations/${violationId}/confirm`,
      {},
    ),
  cancelViolation: (violationId: string, cancellationReason: string) =>
    post<{ violation: Violation }>(
      `/violations/${violationId}/cancel`,
      { cancellationReason },
    ),
  updateOccupancy: (
    spaceId: string,
    newStatus: ParkingSpace['status'],
  ) =>
    request<{ space: ParkingSpace }>(`/spaces/${spaceId}/occupancy`, {
      method: 'PATCH',
      body: JSON.stringify({ newStatus, source: 'MANUAL' }),
    }),
};
