'use client';

import { useState, type FormEvent } from 'react';

import { dashboardApi } from './api';
import { EmptyState } from './empty-state';
import { violationTypes } from './types';
import type { DashboardData, ParkingZone, Vehicle } from './types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type ActionRunner = (
  action: () => Promise<unknown>,
  successMessage: string,
) => Promise<boolean>;

type RoleActionsProps = {
  data: DashboardData;
  disabled: boolean;
  runAction: ActionRunner;
};

function ZoneField({
  id,
  zones,
  value,
  onChange,
  disabled,
}: {
  id: string;
  zones: ParkingZone[];
  value: string;
  onChange: (value: string | null) => void;
  disabled: boolean;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Parking zone</FieldLabel>
      <Select
        value={value || null}
        onValueChange={onChange}
        disabled={disabled || zones.length === 0}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Select a parking zone">
            {zones.find((zone) => zone.id === value)?.name ??
              (value ? 'Select a parking zone' : undefined)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {zones.map((zone) => (
            <SelectItem key={zone.id} value={zone.id}>
              {zone.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {zones.length === 0 && (
        <EmptyState
          size="compact"
          message="No parking zones are available. Ask a parking administrator to create a zone before recording violations or issuing visitor permits."
        />
      )}
    </Field>
  );
}

function VehicleField({
  id,
  vehicles,
  value,
  onChange,
  disabled,
}: {
  id: string;
  vehicles: Vehicle[];
  value: string;
  onChange: (value: string | null) => void;
  disabled: boolean;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Vehicle</FieldLabel>
      <Select
        value={value || null}
        onValueChange={onChange}
        disabled={disabled || vehicles.length === 0}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Select a vehicle">
            {(() => {
              const vehicle = vehicles.find((item) => item.id === value);
              return vehicle
                ? `${vehicle.plateNumber}${
                    vehicle.make || vehicle.model
                      ? ` — ${[vehicle.make, vehicle.model]
                          .filter(Boolean)
                          .join(' ')}`
                      : ''
                  }`
                : value
                  ? 'Select a vehicle'
                  : undefined;
            })()}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {vehicles.map((vehicle) => (
            <SelectItem key={vehicle.id} value={vehicle.id}>
              {vehicle.plateNumber}
              {vehicle.make || vehicle.model
                ? ` — ${[vehicle.make, vehicle.model].filter(Boolean).join(' ')}`
                : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function CampusMemberActions({
  data,
  disabled,
  runAction,
}: RoleActionsProps) {
  const [vehicleId, setVehicleId] = useState('');

  async function registerVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const optionalValue = (name: string) =>
      String(values.get(name) ?? '').trim() || undefined;
    const saved = await runAction(
      () =>
        dashboardApi.createVehicle({
          plateNumber: String(values.get('plateNumber') ?? '').trim(),
          make: optionalValue('make'),
          model: optionalValue('model'),
          color: optionalValue('color'),
        }),
      'Vehicle registered.',
    );
    if (saved) form.reset();
  }

  async function requestPermit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const saved = await runAction(
      () => dashboardApi.createPermitRequest({ vehicleId }),
      'Permit request submitted.',
    );
    if (saved) {
      form.reset();
      setVehicleId('');
    }
  }

  return (
    <section
      aria-label="Campus member actions"
      className="grid gap-4 lg:grid-cols-2"
    >
      <Card>
        <CardHeader>
          <CardTitle>Register a vehicle</CardTitle>
          <CardDescription>
            You can register up to two vehicles on your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.vehicles.length >= 2 ? (
            <p className="text-sm text-muted-foreground">
              Your account already has the maximum of two vehicles.
            </p>
          ) : (
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={registerVehicle}>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="vehicle-plate">License plate</FieldLabel>
                <Input
                  id="vehicle-plate"
                  name="plateNumber"
                  autoComplete="off"
                  required
                  disabled={disabled}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-make">Make</FieldLabel>
                <Input id="vehicle-make" name="make" disabled={disabled} />
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-model">Model</FieldLabel>
                <Input id="vehicle-model" name="model" disabled={disabled} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="vehicle-color">Color</FieldLabel>
                <Input id="vehicle-color" name="color" disabled={disabled} />
              </Field>
              <Button className="sm:col-span-2" disabled={disabled} type="submit">
                Register vehicle
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Request a parking permit</CardTitle>
          <CardDescription>
            Request campus-wide parking permission for one of your vehicles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.vehicles.length === 0 ? (
            <EmptyState
              size="compact"
              message="Register a vehicle before requesting a permit."
            />
          ) : (
            <form className="grid gap-4" onSubmit={requestPermit}>
              <VehicleField
                id="permit-vehicle"
                vehicles={data.vehicles}
                value={vehicleId}
                onChange={(value) => setVehicleId(value ?? '')}
                disabled={disabled}
              />
              <Button disabled={disabled || !vehicleId} type="submit">
                Submit permit request
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function SecurityOfficerActions({
  data,
  disabled,
  runAction,
}: RoleActionsProps) {
  const [permitZoneId, setPermitZoneId] = useState(
    data.zones[0]?.id ?? '',
  );
  const [violationVehicleId, setViolationVehicleId] = useState('');
  const [violationZoneId, setViolationZoneId] = useState(
    data.zones[0]?.id ?? '',
  );
  const [violationType, setViolationType] = useState('');

  async function issueVisitorPermit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runAction(
      () =>
        dashboardApi.createVisitorPermit({
          name: String(values.get('visitorName') ?? '').trim(),
          plateNumber: String(values.get('visitorPlate') ?? '').trim(),
          zoneId: permitZoneId,
        }),
      'Visitor permit issued.',
    );
    if (saved) {
      form.reset();
      setPermitZoneId(data.zones[0]?.id ?? '');
    }
  }

  async function recordViolation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const saved = await runAction(
      () =>
        dashboardApi.createViolation({
          vehicleId: violationVehicleId,
          zoneId: violationZoneId,
          violationType,
          description: String(values.get('description') ?? '').trim(),
        }),
      'Violation recorded for review.',
    );
    if (saved) {
      form.reset();
      setViolationVehicleId('');
      setViolationZoneId(data.zones[0]?.id ?? '');
      setViolationType('');
    }
  }

  return (
    <section
      aria-label="Security officer actions"
      className="grid gap-4 lg:grid-cols-2"
    >
      <Card>
        <CardHeader>
          <CardTitle>Issue a visitor permit</CardTitle>
          <CardDescription>
            Visitor permits are valid for 24 hours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={issueVisitorPermit}>
            <Field>
              <FieldLabel htmlFor="visitor-name">Visitor name</FieldLabel>
              <Input
                id="visitor-name"
                name="visitorName"
                required
                maxLength={160}
                disabled={disabled}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="visitor-plate">License plate</FieldLabel>
              <Input
                id="visitor-plate"
                name="visitorPlate"
                required
                maxLength={32}
                disabled={disabled}
              />
            </Field>
            <ZoneField
              id="visitor-zone"
              zones={data.zones}
              value={permitZoneId}
              onChange={(value) => setPermitZoneId(value ?? '')}
              disabled={disabled}
            />
            <Button
              disabled={disabled || !permitZoneId}
              type="submit"
            >
              Issue visitor permit
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Record a violation</CardTitle>
          <CardDescription>
            Recorded violations are sent to parking administration for review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.vehicles.length === 0 ? (
            <EmptyState
              size="compact"
              message="No vehicles are available to associate with a violation."
            />
          ) : (
            <form className="grid gap-4" onSubmit={recordViolation}>
              <VehicleField
                id="violation-vehicle"
                vehicles={data.vehicles}
                value={violationVehicleId}
                onChange={(value) => setViolationVehicleId(value ?? '')}
                disabled={disabled}
              />
              <ZoneField
                id="violation-zone"
                zones={data.zones}
                value={violationZoneId}
                onChange={(value) => setViolationZoneId(value ?? '')}
                disabled={disabled}
              />
              <Field>
                <FieldLabel htmlFor="violation-type">Violation type</FieldLabel>
                <Select
                  value={violationType || null}
                  onValueChange={(value) => setViolationType(value ?? '')}
                  disabled={disabled}
                >
                  <SelectTrigger id="violation-type" className="w-full">
                    <SelectValue placeholder="Select a violation type" />
                  </SelectTrigger>
                  <SelectContent>
                    {violationTypes.map(({ name }) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="violation-description">
                  Description
                </FieldLabel>
                <Textarea
                  id="violation-description"
                  name="description"
                  required
                  maxLength={2000}
                  disabled={disabled}
                />
              </Field>
              <Button
                disabled={
                  disabled ||
                  !violationVehicleId ||
                  !violationZoneId ||
                  !violationType
                }
                type="submit"
              >
                Record violation
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export function RoleActions(props: RoleActionsProps) {
  switch (props.data.user.role) {
    case 'CAMPUS_MEMBER':
      return <CampusMemberActions {...props} />;
    case 'SECURITY_OFFICER':
      return <SecurityOfficerActions {...props} />;
    default:
      return null;
  }
}
