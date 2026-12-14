export type UserRole =
  | 'CAMPUS_MEMBER'
  | 'PARKING_ADMINISTRATOR'
  | 'SECURITY_OFFICER'
  | 'SYSTEM_ADMINISTRATOR'
  | 'UNIVERSITY_MANAGEMENT';

export type DashboardSection =
  | 'overview'
  | 'parking-spaces'
  | 'gates'
  | 'vehicles'
  | 'permits'
  | 'permit-requests'
  | 'violations'
  | 'actions'
  | 'users';

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  universityId: string | null;
  image: string | null;
};

export type ManagedUser = Pick<
  UserProfile,
  'id' | 'name' | 'email' | 'role' | 'universityId'
> & {
  isActive: boolean;
  banned: boolean;
  createdAt: string;
};

export type ParkingZone = {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
};

export type ParkingSpace = {
  id: string;
  zoneId: string;
  spaceNumber: string;
  status: 'AVAILABLE' | 'OCCUPIED';
};

export type Gate = {
  id: string;
  name: string;
  location: string;
  zoneId: string;
  isActive: boolean;
  status: 'OPEN' | 'CLOSED';
};

export type Vehicle = {
  id: string;
  ownerUserId: string | null;
  plateNumber: string;
  make: string | null;
  model: string | null;
  color: string | null;
};

export type PermitRequest = {
  id: string;
  vehicleId: string;
  requestedByUserId: string;
  zoneId: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  createdAt: string;
};

export type PermitRequestWithDetails = PermitRequest & {
  requesterName: string | null;
  plateNumber: string;
};

export type ParkingPermit = {
  id: string;
  vehicleId: string;
  zoneId: string | null;
  permitType: 'CAMPUS' | 'VISITOR';
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  startDate: string;
  expiryDate: string;
};

export type PermitWithDetails = {
  permit: ParkingPermit;
  plateNumber: string;
  zoneName: string | null;
  visitorName: string | null;
};

export type Violation = {
  id: string;
  vehicleId: string;
  zoneId: string;
  violationType: string;
  description: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  cancellationReason: string | null;
  createdAt: string;
};

export const violationTypes = [
  { name: 'No Permit', fine: '200 EGP' },
  { name: 'Wrong Zone', fine: 'Not specified' },
  { name: 'Blocking a Road', fine: 'Not specified' },
] as const;

export type ViolationWithDetails = {
  violation: Violation;
  plateNumber: string;
  zoneName: string;
};

export type DashboardData = {
  user: UserProfile;
  zones: ParkingZone[];
  spaces: ParkingSpace[];
  gates: Gate[];
  vehicles: Vehicle[];
  permits: PermitWithDetails[];
  requests: PermitRequestWithDetails[];
  violations: ViolationWithDetails[];
};
