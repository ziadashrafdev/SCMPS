'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

import { dashboardApi } from './api';
import { violationTypes } from './types';
import type {
  DashboardData,
  DashboardSection,
  UserRole,
  Vehicle,
} from './types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type ActionRunner = (
  action: () => Promise<unknown>,
  successMessage: string,
) => Promise<boolean>;

type DashboardTablesProps = {
  data: DashboardData;
  disabled: boolean;
  runAction: ActionRunner;
  section: DashboardSection;
};

function matchesSearch(search: string, values: Array<string | null | undefined>) {
  const query = search.trim().toLocaleLowerCase();
  return (
    !query ||
    values
      .filter((value): value is string => value !== null && value !== undefined)
      .join(' ')
      .toLocaleLowerCase()
      .includes(query)
  );
}

function TableSearch({
  label,
  onChange,
  placeholder,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <div className="relative w-full max-w-sm">
      <Search
        aria-hidden="true"
        className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        aria-label={label}
        className="ps-9"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === 'PENDING' || status === 'AVAILABLE'
      ? 'secondary'
      : status === 'CANCELLED' ||
          status === 'REJECTED' ||
          status === 'EXPIRED' ||
          status === 'REVOKED'
        ? 'outline'
        : 'default';

  return (
    <Badge variant={variant}>
      {status.replaceAll('_', ' ').toLowerCase()}
    </Badge>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function VehicleTable({ data }: { data: DashboardData }) {
  const [vehicleDetails, setVehicleDetails] = useState<Vehicle | null>(null);
  const [loadingVehicleId, setLoadingVehicleId] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const filteredVehicles = data.vehicles.filter((vehicle) =>
    matchesSearch(search, [
      vehicle.plateNumber,
      vehicle.make,
      vehicle.model,
      vehicle.color,
    ]),
  );

  async function showVehicleDetails(vehicleId: string) {
    if (vehicleDetails?.id === vehicleId) {
      setVehicleDetails(null);
      return;
    }

    setLoadingVehicleId(vehicleId);
    setDetailsError(null);
    setVehicleDetails(null);

    try {
      const { vehicle } = await dashboardApi.getVehicle(vehicleId);
      setVehicleDetails(vehicle);
    } catch (error) {
      setDetailsError(
        error instanceof Error ? error.message : 'Unable to load vehicle details.',
      );
    } finally {
      setLoadingVehicleId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vehicles</CardTitle>
        <CardDescription>
          {data.user.role === 'CAMPUS_MEMBER'
            ? 'Vehicles registered to your account.'
            : 'Vehicles currently registered in the system.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.vehicles.length === 0 ? (
          <p className="text-sm text-muted-foreground">No vehicles found.</p>
        ) : (
          <div className="space-y-4">
            <TableSearch
              label="Search vehicles"
              onChange={setSearch}
              placeholder="Search by plate, make, model, or color"
              value={search}
            />
            {filteredVehicles.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No matching vehicles.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>License plate</TableHead>
                    <TableHead>Vehicle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVehicles.map((vehicle) => (
                    <TableRow key={vehicle.id}>
                      <TableCell className="font-medium">
                        <Button
                          type="button"
                          variant="link"
                          className="h-auto p-0"
                          aria-controls="vehicle-details"
                          aria-expanded={vehicleDetails?.id === vehicle.id}
                          disabled={loadingVehicleId !== null}
                          onClick={() => void showVehicleDetails(vehicle.id)}
                        >
                          {loadingVehicleId === vehicle.id
                            ? 'Loading...'
                            : vehicle.plateNumber}
                        </Button>
                      </TableCell>
                      <TableCell>
                        {[vehicle.make, vehicle.model, vehicle.color]
                          .filter(Boolean)
                          .join(' ') || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
        {detailsError && (
          <p className="mt-4 text-sm text-destructive" role="alert">
            {detailsError}
          </p>
        )}
        {vehicleDetails && (
          <section
            id="vehicle-details"
            aria-label={`Details for ${vehicleDetails.plateNumber}`}
            className="mt-4 rounded-lg border p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <h3 className="font-medium">Vehicle details</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVehicleDetails(null)}
              >
                Close
              </Button>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">License plate</dt>
                <dd className="font-medium">{vehicleDetails.plateNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Make</dt>
                <dd>{vehicleDetails.make || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Model</dt>
                <dd>{vehicleDetails.model || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Color</dt>
                <dd>{vehicleDetails.color || '—'}</dd>
              </div>
            </dl>
          </section>
        )}
      </CardContent>
    </Card>
  );
}

function PermitTable({ data }: { data: DashboardData }) {
  const [search, setSearch] = useState('');
  const filteredPermits = data.permits.filter(
    ({ permit, plateNumber, zoneName, visitorName }) =>
      matchesSearch(search, [
        plateNumber,
        zoneName,
        visitorName,
        permit.permitType,
        permit.status,
        permit.expiryDate,
      ]),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parking permits</CardTitle>
        <CardDescription>Issued campus and visitor permits.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.permits.length === 0 ? (
          <p className="text-sm text-muted-foreground">No permits found.</p>
        ) : (
          <div className="space-y-4">
            <TableSearch
              label="Search permits"
              onChange={setSearch}
              placeholder="Search by plate, visitor, zone, type, or status"
              value={search}
            />
            {filteredPermits.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No matching permits.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>License plate</TableHead>
                    <TableHead>Coverage</TableHead>
                    <TableHead>Visitor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPermits.map(
                    ({ permit, plateNumber, zoneName, visitorName }) => (
                      <TableRow key={permit.id}>
                        <TableCell className="font-medium">
                          {plateNumber}
                        </TableCell>
                        <TableCell>{zoneName ?? 'Campus-wide'}</TableCell>
                        <TableCell>
                          {permit.permitType === 'VISITOR'
                            ? visitorName ?? '—'
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {permit.permitType === 'VISITOR' ? 'Visitor' : 'Campus'}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={permit.status} />
                        </TableCell>
                        <TableCell>{formatDate(permit.expiryDate)}</TableCell>
                      </TableRow>
                    ),
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PermitRequestTable({
  data,
  disabled,
  runAction,
}: DashboardTablesProps) {
  const [rejectionReasons, setRejectionReasons] = useState<
    Record<string, string>
  >({});
  const [expiryDates, setExpiryDates] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const filteredRequests = data.requests.filter((request) =>
    matchesSearch(search, [
      request.requesterName,
      request.plateNumber,
      request.status,
      request.rejectionReason,
      request.createdAt,
    ]),
  );
  const [minimumExpiryDate] = useState(() => {
    const date = new Date();
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 10);
  });
  const canReview = data.user.role === 'UNIVERSITY_MANAGEMENT';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Permit requests</CardTitle>
        <CardDescription>
          {canReview
            ? 'Approve campus-wide parking and choose the permit expiry date.'
            : 'The status of your submitted requests.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No permit requests found.
          </p>
        ) : (
          <div className="space-y-4">
            <TableSearch
              label="Search permit requests"
              onChange={setSearch}
              placeholder="Search by requester, plate, status, or reason"
              value={search}
            />
            {filteredRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No matching permit requests.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    {canReview && <TableHead>Requested by</TableHead>}
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Status</TableHead>
                    {canReview && <TableHead>Review</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      {canReview && (
                        <TableCell>
                          {request.requesterName ?? 'Deleted user'}
                        </TableCell>
                      )}
                      <TableCell>{request.plateNumber}</TableCell>
                      <TableCell>{formatDate(request.createdAt)}</TableCell>
                      <TableCell>
                        <StatusBadge status={request.status} />
                        {request.rejectionReason && (
                          <p className="mt-1 whitespace-normal text-xs text-muted-foreground">
                            {request.rejectionReason}
                          </p>
                        )}
                      </TableCell>
                      {canReview && (
                        <TableCell>
                          {request.status === 'PENDING' ? (
                            <div className="flex min-w-56 flex-col gap-2">
                              <Input
                                aria-label={`Permit expiry date for request ${request.id}`}
                                type="date"
                                required
                                min={minimumExpiryDate}
                                value={expiryDates[request.id] ?? ''}
                                disabled={disabled}
                                onChange={(event) =>
                                  setExpiryDates((current) => ({
                                    ...current,
                                    [request.id]: event.target.value,
                                  }))
                                }
                              />
                              <Button
                                size="sm"
                                disabled={disabled || !expiryDates[request.id]}
                                onClick={() =>
                                  void runAction(
                                    () =>
                                      dashboardApi.approvePermitRequest(
                                        request.id,
                                        new Date(
                                          `${expiryDates[request.id]}T23:59:59.999`,
                                        ).toISOString(),
                                      ),
                                    'Permit request approved.',
                                  )
                                }
                              >
                                Approve
                              </Button>
                              <Input
                                aria-label={`Rejection reason for request ${request.id}`}
                                value={rejectionReasons[request.id] ?? ''}
                                maxLength={1000}
                                placeholder="Reason for rejection"
                                disabled={disabled}
                                onChange={(event) =>
                                  setRejectionReasons((current) => ({
                                    ...current,
                                    [request.id]: event.target.value,
                                  }))
                                }
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={
                                  disabled ||
                                  !rejectionReasons[request.id]?.trim()
                                }
                                onClick={() =>
                                  void runAction(
                                    () =>
                                      dashboardApi.rejectPermitRequest(
                                        request.id,
                                        rejectionReasons[request.id].trim(),
                                      ),
                                    'Permit request rejected.',
                                  )
                                }
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ParkingSpaceTable({
  data,
  disabled,
  runAction,
}: DashboardTablesProps) {
  const canUpdateOccupancy: UserRole[] = [
    'SECURITY_OFFICER',
    'PARKING_ADMINISTRATOR',
    'SYSTEM_ADMINISTRATOR',
  ];
  const canUpdate = canUpdateOccupancy.includes(data.user.role);
  const canManage =
    data.user.role === 'PARKING_ADMINISTRATOR' ||
    data.user.role === 'SYSTEM_ADMINISTRATOR';
  const [zoneName, setZoneName] = useState('');
  const [zoneDescription, setZoneDescription] = useState('');
  const [zoneCapacity, setZoneCapacity] = useState('20');
  const [selectedZoneId, setSelectedZoneId] = useState(data.zones[0]?.id ?? '');
  const [spaceNumber, setSpaceNumber] = useState('');
  const [search, setSearch] = useState('');
  const filteredZones = data.zones.filter(
    (zone) =>
      matchesSearch(search, [zone.name, zone.description]) ||
      data.spaces.some(
        (space) =>
          space.zoneId === zone.id &&
          matchesSearch(search, [space.spaceNumber, space.status]),
      ),
  );

  return (
    <div className="space-y-6">
      {canManage && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Add parking zone</CardTitle>
              <CardDescription>
                Creating a zone also creates its numbered parking spaces.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Input
                aria-label="Zone name"
                placeholder="Zone name"
                value={zoneName}
                onChange={(event) => setZoneName(event.target.value)}
              />
              <Input
                aria-label="Zone description"
                placeholder="Description"
                value={zoneDescription}
                onChange={(event) => setZoneDescription(event.target.value)}
              />
              <Input
                aria-label="Zone capacity"
                type="number"
                min="0"
                max="5000"
                value={zoneCapacity}
                onChange={(event) => setZoneCapacity(event.target.value)}
              />
              <Button
                disabled={disabled || !zoneName.trim() || zoneCapacity === ''}
                onClick={() =>
                  void runAction(
                    () =>
                      dashboardApi.createZone({
                        name: zoneName.trim(),
                        description: zoneDescription.trim() || undefined,
                        capacity: Number(zoneCapacity),
                      }),
                    `Zone ${zoneName.trim()} created.`,
                  )
                }
              >
                Add zone
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Add parking space</CardTitle>
              <CardDescription>Add an extra space to a zone.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <select
                className="h-9 rounded-md border bg-background px-3 text-sm"
                value={selectedZoneId}
                onChange={(event) => setSelectedZoneId(event.target.value)}
              >
                {data.zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </select>
              <Input
                aria-label="Space number"
                placeholder="Space number"
                value={spaceNumber}
                onChange={(event) => setSpaceNumber(event.target.value)}
              />
              <Button
                disabled={disabled || !selectedZoneId || !spaceNumber.trim()}
                onClick={() =>
                  void runAction(
                    () =>
                      dashboardApi.createSpace(
                        selectedZoneId,
                        spaceNumber.trim(),
                      ),
                    `Space ${spaceNumber.trim()} added.`,
                  )
                }
              >
                Add space
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {data.zones.length > 0 && (
        <TableSearch
          label="Search parking zones and spaces"
          onChange={setSearch}
          placeholder="Search by zone, space number, or occupancy"
          value={search}
        />
      )}
      {data.zones.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No parking zones have been added yet.
        </p>
      ) : filteredZones.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No matching parking zones or spaces.
        </p>
      ) : (
        filteredZones.map((zone) => {
          const allSpaces = data.spaces.filter(
            (space) => space.zoneId === zone.id,
          );
          const zoneMatches = matchesSearch(search, [
            zone.name,
            zone.description,
          ]);
          const spaces =
            zoneMatches || !search.trim()
              ? allSpaces
              : allSpaces.filter((space) =>
                  matchesSearch(search, [space.spaceNumber, space.status]),
                );
          const occupied = allSpaces.filter(
            (space) => space.status === 'OCCUPIED',
          ).length;
          return (
            <Card key={zone.id}>
              <CardHeader>
                <CardTitle>{zone.name}</CardTitle>
                <CardDescription>
                  {occupied} occupied / {allSpaces.length} spaces
                </CardDescription>
              </CardHeader>
              <CardContent>
                {canManage && (
                  <div className="mb-4 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() =>
                        void runAction(
                          () => dashboardApi.deleteZone(zone.id),
                          `Zone ${zone.name} deleted.`,
                        )
                      }
                    >
                      Delete zone
                    </Button>
                  </div>
                )}
                {spaces.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No parking spaces in this zone.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8">
                    {spaces.map((space) => {
                      const nextStatus =
                        space.status === 'AVAILABLE' ? 'OCCUPIED' : 'AVAILABLE';
                      const occupiedSpace = space.status === 'OCCUPIED';
                      return (
                        <button
                          key={space.id}
                          type="button"
                          disabled={!canUpdate}
                          aria-disabled={disabled || !canUpdate}
                          onClick={() => {
                            if (disabled || !canUpdate) return;
                            void runAction(
                              () =>
                                dashboardApi.updateOccupancy(
                                  space.id,
                                  nextStatus,
                                ),
                              `Space ${space.spaceNumber} marked ${nextStatus.toLowerCase()}.`,
                            );
                          }}
                          className={`rounded-xl border p-4 text-center transition ${
                            occupiedSpace
                              ? 'border-red-300 bg-red-50 text-red-900'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          } ${canUpdate ? 'cursor-pointer hover:shadow-sm' : 'cursor-default'} ${disabled ? 'cursor-wait opacity-70' : ''}`}
                        >
                          <span className="block text-lg font-semibold">
                            {space.spaceNumber}
                          </span>
                          <span className="mt-1 block text-xs font-medium uppercase">
                            {occupiedSpace ? 'Occupied' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

function GateTable({
  data,
  disabled,
  runAction,
}: DashboardTablesProps) {
  const canManage =
    data.user.role === 'PARKING_ADMINISTRATOR' ||
    data.user.role === 'SYSTEM_ADMINISTRATOR';
  const canControl =
    canManage || data.user.role === 'SECURITY_OFFICER';
  const [gateName, setGateName] = useState('');
  const [gateLocation, setGateLocation] = useState('');
  const [gateZoneId, setGateZoneId] = useState(data.zones[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const filteredGates = data.gates.filter((gate) => {
    const zoneName = data.zones.find((zone) => zone.id === gate.zoneId)?.name;
    return matchesSearch(search, [
      gate.name,
      gate.location,
      gate.status,
      zoneName,
    ]);
  });

  return (
    <div className="space-y-6">
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Add gate</CardTitle>
            <CardDescription>
              Create an entry or exit gate for a parking zone.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Input
              aria-label="Gate name"
              placeholder="Gate name"
              value={gateName}
              onChange={(event) => setGateName(event.target.value)}
            />
            <Input
              aria-label="Gate location"
              placeholder="Gate location"
              value={gateLocation}
              onChange={(event) => setGateLocation(event.target.value)}
            />
            <select
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={gateZoneId}
              onChange={(event) => setGateZoneId(event.target.value)}
            >
              {data.zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
            <Button
              disabled={
                disabled ||
                !gateName.trim() ||
                !gateLocation.trim() ||
                !gateZoneId
              }
              onClick={() =>
                void runAction(
                  () =>
                    dashboardApi.createGate({
                      name: gateName.trim(),
                      location: gateLocation.trim(),
                      zoneId: gateZoneId,
                    }),
                  `Gate ${gateName.trim()} created.`,
                )
              }
            >
              Add gate
            </Button>
          </CardContent>
        </Card>
      )}

      {data.gates.length > 0 && (
        <TableSearch
          label="Search gates"
          onChange={setSearch}
          placeholder="Search by gate, location, zone, or status"
          value={search}
        />
      )}
      {data.gates.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">No gates found.</p>
          </CardContent>
        </Card>
      ) : filteredGates.length === 0 ? (
        <p className="text-sm text-muted-foreground">No matching gates.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGates.map((gate) => {
            const zone = data.zones.find((item) => item.id === gate.zoneId);
            const isOpen = gate.status === 'OPEN';
            return (
              <Card key={gate.id}>
                <CardHeader>
                  <CardTitle>{gate.name}</CardTitle>
                  <CardDescription>
                    {zone?.name ?? 'Unknown zone'} · {gate.location}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Badge variant={isOpen ? 'default' : 'secondary'}>
                    {isOpen ? 'Open' : 'Closed'}
                  </Badge>
                  {canControl && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={disabled || isOpen}
                        onClick={() =>
                          void runAction(
                            () => dashboardApi.updateGateStatus(gate.id, 'OPEN'),
                            `Gate ${gate.name} opened.`,
                          )
                        }
                      >
                        Open
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={disabled || !isOpen}
                        onClick={() =>
                          void runAction(
                            () => dashboardApi.updateGateStatus(gate.id, 'CLOSED'),
                            `Gate ${gate.name} closed.`,
                          )
                        }
                      >
                        Close
                      </Button>
                    </div>
                  )}
                  {canManage && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() =>
                        void runAction(
                          () => dashboardApi.deleteGate(gate.id),
                          `Gate ${gate.name} deleted.`,
                        )
                      }
                    >
                      Delete
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ViolationTable({
  data,
  disabled,
  runAction,
}: DashboardTablesProps) {
  const [cancellationReasons, setCancellationReasons] = useState<
    Record<string, string>
  >({});
  const [search, setSearch] = useState('');
  const filteredViolations = data.violations.filter(
    ({ violation, plateNumber, zoneName }) =>
      matchesSearch(search, [
        plateNumber,
        zoneName,
        violation.violationType,
        violation.description,
        violation.status,
        violation.cancellationReason,
        violation.createdAt,
      ]),
  );
  const canReview =
    data.user.role === 'PARKING_ADMINISTRATOR' ||
    data.user.role === 'SYSTEM_ADMINISTRATOR';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Violations</CardTitle>
        <CardDescription>
          Recorded parking violations and their review status.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {data.violations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No violations found.
            </p>
          ) : (
            <div className="space-y-4">
              <TableSearch
                label="Search violations"
                onChange={setSearch}
                placeholder="Search by plate, zone, type, description, or status"
                value={search}
              />
              {filteredViolations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No matching violations.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Zone</TableHead>
                      <TableHead>Violation</TableHead>
                      <TableHead>Recorded</TableHead>
                      <TableHead>Status</TableHead>
                      {canReview && <TableHead>Review</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredViolations.map(
                      ({ violation, plateNumber, zoneName }) => (
                        <TableRow key={violation.id}>
                          <TableCell className="font-medium">
                            {plateNumber}
                          </TableCell>
                          <TableCell>{zoneName}</TableCell>
                          <TableCell className="min-w-48 whitespace-normal">
                            <p>{violation.violationType}</p>
                            <p className="text-xs text-muted-foreground">
                              {violation.description}
                            </p>
                          </TableCell>
                          <TableCell>
                            {formatDate(violation.createdAt)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={violation.status} />
                            {violation.cancellationReason && (
                              <p className="mt-1 whitespace-normal text-xs text-muted-foreground">
                                {violation.cancellationReason}
                              </p>
                            )}
                          </TableCell>
                          {canReview && (
                            <TableCell>
                              {violation.status === 'PENDING' ? (
                                <div className="flex min-w-56 flex-col gap-2">
                                  <Button
                                    size="sm"
                                    disabled={disabled}
                                    onClick={() =>
                                      void runAction(
                                        () =>
                                          dashboardApi.confirmViolation(
                                            violation.id,
                                          ),
                                        'Violation confirmed and fine created.',
                                      )
                                    }
                                  >
                                    Confirm
                                  </Button>
                                  <Input
                                    aria-label={`Cancellation reason for violation ${violation.id}`}
                                    value={
                                      cancellationReasons[violation.id] ?? ''
                                    }
                                    maxLength={1000}
                                    placeholder="Reason for cancellation"
                                    disabled={disabled}
                                    onChange={(event) =>
                                      setCancellationReasons((current) => ({
                                        ...current,
                                        [violation.id]: event.target.value,
                                      }))
                                    }
                                  />
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                      disabled ||
                                      !cancellationReasons[
                                        violation.id
                                      ]?.trim()
                                    }
                                    onClick={() =>
                                      void runAction(
                                        () =>
                                          dashboardApi.cancelViolation(
                                            violation.id,
                                            cancellationReasons[
                                              violation.id
                                            ].trim(),
                                          ),
                                        'Violation cancelled.',
                                      )
                                    }
                                  >
                                    Cancel violation
                                  </Button>
                                </div>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      ),
                    )}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
          <div>
            <h3 className="mb-2 text-sm font-medium">
              Violation types and fines
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fine</TableHead>
                  <TableHead>Violation Type</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {violationTypes.map(({ name, fine }) => (
                  <TableRow key={name}>
                    <TableCell>{fine}</TableCell>
                    <TableCell>{name}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardTables(props: DashboardTablesProps) {
  switch (props.section) {
    case 'parking-spaces':
      return <ParkingSpaceTable {...props} />;
    case 'gates':
      return <GateTable {...props} />;
    case 'vehicles':
      return <VehicleTable data={props.data} />;
    case 'permits':
      return <PermitTable data={props.data} />;
    case 'permit-requests':
      return props.data.user.role === 'CAMPUS_MEMBER' ||
        props.data.user.role === 'UNIVERSITY_MANAGEMENT' ? (
        <PermitRequestTable {...props} />
      ) : null;
    case 'violations':
      return <ViolationTable {...props} />;
    default:
      return null;
  }
}
