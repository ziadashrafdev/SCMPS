import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'CAMPUS_MEMBER',
  'PARKING_ADMINISTRATOR',
  'SECURITY_OFFICER',
  'SYSTEM_ADMINISTRATOR',
  'UNIVERSITY_MANAGEMENT',
]);

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: userRoleEnum('role').notNull().default('CAMPUS_MEMBER'),
    universityId: text('university_id').unique(),
    isActive: boolean('is_active').notNull().default(true),
    banned: boolean('banned').notNull().default(false),
    banReason: text('ban_reason'),
    banExpires: timestamp('ban_expires', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('user_role_idx').on(table.role),
    index('user_university_id_idx').on(table.universityId),
  ],
);

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    impersonatedBy: text('impersonated_by'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_id_idx').on(table.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {
      withTimezone: true,
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('account_user_id_idx').on(table.userId)],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerUserId: text('owner_user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    plateNumber: text('plate_number').notNull().unique(),
    make: text('make'),
    model: text('model'),
    color: text('color'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('vehicles_owner_idx').on(table.ownerUserId),
    index('vehicles_plate_idx').on(table.plateNumber),
  ],
);

export const parkingZones = pgTable(
  'parking_zones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    description: text('description'),
    capacity: integer('capacity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('parking_zones_capacity_nonnegative', sql`${table.capacity} >= 0`),
  ],
);

export const parkingSpaceStatusEnum = pgEnum('parking_space_status', [
  'AVAILABLE',
  'OCCUPIED',
]);
export const parkingSpaces = pgTable(
  'parking_spaces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    zoneId: uuid('zone_id')
      .notNull()
      .references(() => parkingZones.id, { onDelete: 'cascade' }),
    spaceNumber: text('space_number').notNull(),
    status: parkingSpaceStatusEnum('status').notNull().default('AVAILABLE'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('parking_spaces_zone_space_unique').on(
      table.zoneId,
      table.spaceNumber,
    ),
    index('parking_spaces_zone_idx').on(table.zoneId),
    index('parking_spaces_status_idx').on(table.status),
  ],
);

export const gateStatusEnum = pgEnum('gate_status', [
  'OPEN',
  'CLOSED',
]);

export const permitRequestStatusEnum = pgEnum('permit_request_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
]);
export const permitRequests = pgTable(
  'permit_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    requestedByUserId: text('requested_by_user_id')
      .references(() => user.id, { onDelete: 'set null' }),
    zoneId: uuid('zone_id').references(() => parkingZones.id, {
      onDelete: 'restrict',
    }),
    status: permitRequestStatusEnum('status').notNull().default('PENDING'),
    rejectionReason: text('rejection_reason'),
    reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('permit_requests_vehicle_idx').on(table.vehicleId),
    index('permit_requests_requested_by_idx').on(table.requestedByUserId),
    index('permit_requests_zone_idx').on(table.zoneId),
    index('permit_requests_status_idx').on(table.status),
    check(
      'permit_requests_rejection_reason',
      sql`(${table.status} != 'REJECTED') OR (${table.rejectionReason} IS NOT NULL AND btrim(${table.rejectionReason}) != '')`,
    ),
  ],
);

export const visitors = pgTable(
  'visitors',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    plateNumber: text('plate_number').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('visitors_plate_idx').on(table.plateNumber)],
);

export const permitTypeEnum = pgEnum('permit_type', ['CAMPUS', 'VISITOR']);
export const permitStatusEnum = pgEnum('permit_status', [
  'ACTIVE',
  'EXPIRED',
  'REVOKED',
]);
export const parkingPermits = pgTable(
  'parking_permits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    zoneId: uuid('zone_id').references(() => parkingZones.id, {
      onDelete: 'restrict',
    }),
    permitType: permitTypeEnum('permit_type').notNull(),
    status: permitStatusEnum('status').notNull().default('ACTIVE'),
    requestId: uuid('request_id')
      .unique()
      .references(() => permitRequests.id, { onDelete: 'restrict' }),
    visitorId: uuid('visitor_id').references(() => visitors.id, {
      onDelete: 'restrict',
    }),
    issuedByUserId: text('issued_by_user_id')
      .references(() => user.id, { onDelete: 'set null' }),
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    expiryDate: timestamp('expiry_date', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('parking_permits_vehicle_idx').on(table.vehicleId),
    index('parking_permits_zone_idx').on(table.zoneId),
    index('parking_permits_status_idx').on(table.status),
    index('parking_permits_expiry_idx').on(table.expiryDate),
    check(
      'parking_permits_combination',
      sql`(${table.permitType} = 'CAMPUS' AND ${table.requestId} IS NOT NULL AND ${table.visitorId} IS NULL) OR (${table.permitType} = 'VISITOR' AND ${table.requestId} IS NULL AND ${table.visitorId} IS NOT NULL)`,
    ),
  ],
);

export const violationStatusEnum = pgEnum('violation_status', [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
]);
export const violations = pgTable(
  'violations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    recordedByUserId: text('recorded_by_user_id')
      .references(() => user.id, { onDelete: 'set null' }),
    zoneId: uuid('zone_id')
      .notNull()
      .references(() => parkingZones.id, { onDelete: 'restrict' }),
    violationType: text('violation_type').notNull(),
    description: text('description').notNull(),
    status: violationStatusEnum('status').notNull().default('PENDING'),
    cancellationReason: text('cancellation_reason'),
    reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('violations_vehicle_idx').on(table.vehicleId),
    index('violations_recorded_by_idx').on(table.recordedByUserId),
    index('violations_zone_idx').on(table.zoneId),
    index('violations_status_idx').on(table.status),
    check(
      'violations_cancellation_reason',
      sql`(${table.status} != 'CANCELLED') OR (${table.cancellationReason} IS NOT NULL AND btrim(${table.cancellationReason}) != '')`,
    ),
  ],
);

export const fines = pgTable(
  'fines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    violationId: uuid('violation_id')
      .notNull()
      .unique()
      .references(() => violations.id, { onDelete: 'restrict' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check('fines_amount_positive', sql`${table.amount} > 0`)],
);

export const gates = pgTable(
  'gates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    location: text('location').notNull(),
    zoneId: uuid('zone_id')
      .notNull()
      .references(() => parkingZones.id, { onDelete: 'restrict' }),
    isActive: boolean('is_active').notNull().default(true),
    status: gateStatusEnum('status').notNull().default('CLOSED'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('gates_zone_idx').on(table.zoneId),
    index('gates_active_idx').on(table.isActive),
  ],
);

export const accessEventTypeEnum = pgEnum('access_event_type', [
  'ENTRY',
  'EXIT',
  'VERIFICATION',
]);
export const authorizationStatusEnum = pgEnum('authorization_status', [
  'AUTHORIZED',
  'UNAUTHORIZED',
]);
export const accessLogs = pgTable(
  'access_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id').references(() => vehicles.id, {
      onDelete: 'set null',
    }),
    gateId: uuid('gate_id').references(() => gates.id, {
      onDelete: 'set null',
    }),
    zoneId: uuid('zone_id').references(() => parkingZones.id, {
      onDelete: 'set null',
    }),
    recognizedPlate: text('recognized_plate').notNull(),
    eventType: accessEventTypeEnum('event_type').notNull(),
    authorizationStatus: authorizationStatusEnum(
      'authorization_status',
    ).notNull(),
    details: text('details'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('access_logs_vehicle_idx').on(table.vehicleId),
    index('access_logs_zone_idx').on(table.zoneId),
    index('access_logs_plate_idx').on(table.recognizedPlate),
    index('access_logs_created_idx').on(table.createdAt),
  ],
);

export const occupancySourceEnum = pgEnum('occupancy_source', [
  'SENSOR',
  'MANUAL',
]);
export const occupancyHistory = pgTable(
  'occupancy_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    parkingSpaceId: uuid('parking_space_id')
      .notNull()
      .references(() => parkingSpaces.id, { onDelete: 'cascade' }),
    previousStatus: parkingSpaceStatusEnum('previous_status').notNull(),
    newStatus: parkingSpaceStatusEnum('new_status').notNull(),
    source: occupancySourceEnum('source').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('occupancy_history_space_idx').on(table.parkingSpaceId),
    index('occupancy_history_created_idx').on(table.createdAt),
  ],
);

export const finePolicies = pgTable(
  'fine_policies',
  {
    violationType: text('violation_type').primaryKey(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  },
  (table) => [check('fine_policies_amount_positive', sql`${table.amount} > 0`)],
);
