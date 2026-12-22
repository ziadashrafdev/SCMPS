'use client';

import { authClient } from '@scmps/auth/client';
import {
  ArrowUpRight,
  BadgeCheck,
  CarFront,
  ClipboardList,
  LoaderCircle,
  LogOut,
  Monitor,
  Moon,
  ParkingCircle,
  RefreshCw,
  Sun,
} from 'lucide-react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { toast } from 'sonner';

import { dashboardApi } from './api';
import { DashboardSidebar } from './dashboard-sidebar';
import { DashboardTables } from './dashboard-tables';
import { EmptyState } from './empty-state';
import { RoleActions } from './role-actions';
import { UserManagement } from './user-management';
import type { DashboardData, DashboardSection, UserRole } from './types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const roleLabels: Record<UserRole, string> = {
  CAMPUS_MEMBER: 'Campus member',
  PARKING_ADMINISTRATOR: 'Parking administrator',
  SECURITY_OFFICER: 'Security officer',
  SYSTEM_ADMINISTRATOR: 'System administrator',
  UNIVERSITY_MANAGEMENT: 'University management',
};

function ThemeModeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <Select
      value={mounted ? theme : 'system'}
      onValueChange={(value) => {
        if (value) setTheme(value);
      }}
    >
      <SelectTrigger
        aria-label='Theme mode'
        className='w-33'
        disabled={!mounted}
      >
        <SelectValue>
          {theme === 'light' ? (
            <>
              <Sun aria-hidden='true' /> Light
            </>
          ) : theme === 'dark' ? (
            <>
              <Moon aria-hidden='true' /> Dark
            </>
          ) : (
            <>
              <Monitor aria-hidden='true' /> System
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value='light'>
          <Sun aria-hidden='true' /> Light
        </SelectItem>
        <SelectItem value='dark'>
          <Moon aria-hidden='true' /> Dark
        </SelectItem>
        <SelectItem value='system'>
          <Monitor aria-hidden='true' /> System
        </SelectItem>
      </SelectContent>
    </Select>
  );
}

const sectionContent: Record<
  DashboardSection,
  { title: string; description: string }
> = {
  overview: {
    title: 'Welcome to your dashboard',
    description: 'A quick overview of your campus parking activity.',
  },
  'parking-spaces': {
    title: 'Parking spaces',
    description: 'View current occupancy and update space availability.',
  },
  gates: {
    title: 'Gates',
    description: 'Monitor and control parking entry and exit gates.',
  },
  vehicles: {
    title: 'Vehicles',
    description: 'Review vehicles available to your account and role.',
  },
  permits: {
    title: 'Parking permits',
    description: 'View campus and visitor permits and their expiry dates.',
  },
  'permit-requests': {
    title: 'Permit requests',
    description: 'Track your requests or review requests awaiting approval.',
  },
  violations: {
    title: 'Violations',
    description: 'Review recorded parking violations and their status.',
  },
  actions: {
    title: 'Quick actions',
    description: 'Complete parking tasks available for your role.',
  },
  users: {
    title: 'User management',
    description: 'Review accounts, assign roles, and manage account access.',
  },
};

async function fetchDashboardData(): Promise<DashboardData> {
  const { user } = await dashboardApi.getCurrentUser();
  const canViewRequests =
    user.role === 'CAMPUS_MEMBER' ||
    user.role === 'PARKING_ADMINISTRATOR' ||
    user.role === 'UNIVERSITY_MANAGEMENT';

  const [
    zonesResult,
    vehiclesResult,
    permitsResult,
    violationsResult,
    requestsResult,
    gatesResult,
  ] = await Promise.all([
    dashboardApi.listZones(),
    dashboardApi.listVehicles(),
    dashboardApi.listPermits(),
    dashboardApi.listViolations(),
    canViewRequests
      ? dashboardApi.listPermitRequests()
      : Promise.resolve({ requests: [] }),
    dashboardApi.listGates(),
  ]);

  const spacesByZone = await Promise.all(
    zonesResult.zones.map((zone) => dashboardApi.listSpaces(zone.id)),
  );

  return {
    user,
    zones: zonesResult.zones,
    spaces: spacesByZone.flatMap(({ spaces }) => spaces),
    gates: gatesResult.gates,
    vehicles: vehiclesResult.vehicles,
    permits: permitsResult.permits,
    requests: requestsResult.requests,
    violations: violationsResult.violations,
  };
}

function MetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  icon: typeof ParkingCircle;
}) {
  return (
    <Card className='bg-gradient-to-br from-card to-muted/30'>
      <CardHeader className='flex flex-row items-center justify-between gap-4'>
        <div className='space-y-2'>
          <CardDescription>{label}</CardDescription>
          <CardTitle className='text-3xl font-semibold tracking-tight tabular-nums'>
            {value}
          </CardTitle>
        </div>
        <div className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
          <Icon className='size-5' aria-hidden='true' />
        </div>
      </CardHeader>
    </Card>
  );
}

export function Dashboard({ section }: { section: DashboardSection }) {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const isWorkingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setData(await fetchDashboardData());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to load dashboard data.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchDashboardData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load dashboard data.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const runAction = useCallback(
    async (action: () => Promise<unknown>, successMessage: string) => {
      if (isWorkingRef.current) return false;
      isWorkingRef.current = true;
      setIsWorking(true);
      setError(null);

      try {
        await action();
        toast.success(successMessage);
        try {
          setData(await fetchDashboardData());
        } catch (refreshError) {
          toast.error(
            `The change was saved, but the dashboard could not refresh: ${
              refreshError instanceof Error
                ? refreshError.message
                : 'Unknown error.'
            }`,
          );
        }
        return true;
      } catch (actionError) {
        toast.error(
          actionError instanceof Error
            ? actionError.message
            : 'The requested action could not be completed.',
        );
        return false;
      } finally {
        isWorkingRef.current = false;
        setIsWorking(false);
      }
    },
    [],
  );

  async function signOut() {
    setIsWorking(true);
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        throw new Error(result.error.message || 'Unable to sign out.');
      }
      router.replace('/login');
      router.refresh();
    } catch (signOutError) {
      toast.error(
        signOutError instanceof Error
          ? signOutError.message
          : 'Unable to sign out.',
      );
    } finally {
      setIsWorking(false);
    }
  }

  if (!data) {
    return (
      <TooltipProvider>
        <SidebarProvider defaultOpen className='bg-muted/40'>
          <DashboardSidebar
            data={null}
            disabled={isWorking}
            onSignOut={() => void signOut()}
            activeSection={section}
          />
          <SidebarInset className='min-h-svh bg-muted/30'>
            <header className='flex h-14 shrink-0 items-center gap-2 border-b border-border/70 bg-background/85 px-4 backdrop-blur rounded-tl-xl rounded-tr-xl'>
              <SidebarTrigger />
              <Separator orientation='vertical' className='mx-1 h-4' />
              <p className='truncate text-sm font-medium'>
                {sectionContent[section].title}
              </p>
            </header>
            <main className='flex flex-1 items-start justify-center p-4 pt-12 md:p-8 md:pt-16'>
              <Card className='w-full max-w-2xl'>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2'>
                    {isLoading ? (
                      <>
                        <LoaderCircle
                          className='size-5 animate-spin text-muted-foreground'
                          aria-hidden='true'
                        />
                        Loading your dashboard
                      </>
                    ) : (
                      'Dashboard unavailable'
                    )}
                  </CardTitle>
                  <CardDescription>
                    {isLoading
                      ? 'Connecting to the parking management API...'
                      : error}
                  </CardDescription>
                </CardHeader>
                {!isLoading && (
                  <CardContent className='flex flex-wrap gap-2'>
                    <Button onClick={() => void load()}>
                      <RefreshCw />
                      Try again
                    </Button>
                    <Button variant='outline' onClick={() => void signOut()}>
                      <LogOut />
                      Sign out
                    </Button>
                  </CardContent>
                )}
              </Card>
            </main>
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    );
  }

  const occupiedSpaces = data.spaces.filter(
    (space) => space.status === 'OCCUPIED',
  ).length;
  const openGates = data.gates.filter(
    (gate) => gate.isActive && gate.status === 'OPEN',
  ).length;
  const closedGates = data.gates.filter(
    (gate) => gate.isActive && gate.status === 'CLOSED',
  ).length;
  const pendingRequests = data.requests.filter(
    (request) => request.status === 'PENDING',
  ).length;
  const pendingViolations = data.violations.filter(
    (item) => item.violation.status === 'PENDING',
  ).length;
  const pendingCount =
    data.user.role === 'PARKING_ADMINISTRATOR'
      ? pendingRequests + pendingViolations
      : data.user.role === 'UNIVERSITY_MANAGEMENT' ||
          data.user.role === 'CAMPUS_MEMBER'
        ? pendingRequests
        : pendingViolations;

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen className='bg-muted/40'>
        <DashboardSidebar
          data={data}
          disabled={isWorking}
          onSignOut={() => void signOut()}
          activeSection={section}
        />
        <SidebarInset className='min-h-svh bg-muted/30'>
          <header className='sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-border/70 bg-background/85 px-4 backdrop-blur rounded-tl-xl rounded-tr-xl'>
            <SidebarTrigger />
            <Separator orientation='vertical' className='mx-1 h-4' />
            <div className='min-w-0'>
              <p className='truncate text-sm font-medium'>
                {sectionContent[section].title}
              </p>
            </div>
            <div className='ms-auto'>
              <ThemeModeToggle />
            </div>
          </header>

          <div className='mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 p-5 sm:p-6 lg:p-8'>
            <header className='flex flex-wrap items-end justify-between gap-4'>
              <div className='space-y-2'>
                <p className='inline-flex items-center gap-2 rounded-full border border-border/70 bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm'>
                  <span className='size-1.5 rounded-full bg-primary' aria-hidden='true' />
                  {roleLabels[data.user.role]}
                </p>
                <h1 className='text-3xl font-semibold tracking-tight sm:text-4xl'>
                  {sectionContent[section].title}
                </h1>
                <p className='max-w-2xl text-sm leading-6 text-muted-foreground'>
                  {sectionContent[section].description}
                </p>
              </div>
            </header>

            {section === 'overview' && (
              <div className='space-y-6'>
                <section
                  aria-label='Dashboard summary'
                  className='grid gap-4 sm:grid-cols-2 xl:grid-cols-5'
                >
                  <MetricCard
                    label='Parking zones'
                    value={data.zones.length}
                    icon={ParkingCircle}
                  />
                  <MetricCard
                    label='Occupied spaces'
                    value={`${occupiedSpaces}/${data.spaces.length}`}
                    icon={ParkingCircle}
                  />
                  <MetricCard
                    label='Vehicles'
                    value={data.vehicles.length}
                    icon={CarFront}
                  />
                  <MetricCard
                    label='Active permits'
                    value={
                      data.permits.filter(
                        (item) => item.permit.status === 'ACTIVE',
                      ).length
                    }
                    icon={BadgeCheck}
                  />
                  <MetricCard
                    label='Items needing review'
                    value={pendingCount}
                    icon={ClipboardList}
                  />
                </section>

                <section
                  aria-label='Parking operations'
                  className='grid gap-6 xl:grid-cols-2'
                >
                  <Card>
                    <CardHeader className='flex flex-row items-start justify-between gap-4'>
                      <div>
                        <CardTitle>Zone occupancy</CardTitle>
                        <CardDescription>
                          Available and occupied spaces across your parking zones.
                        </CardDescription>
                      </div>
                      <Link
                        href='/dashboard/parking-spaces'
                        className='inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline'
                      >
                        View spaces <ArrowUpRight className='size-4' />
                      </Link>
                    </CardHeader>
                    <CardContent className='space-y-5'>
                      {data.zones.length === 0 ? (
                        <EmptyState message='No parking zones have been added yet.' />
                      ) : (
                        data.zones.map((zone) => {
                          const spaces = data.spaces.filter(
                            (space) => space.zoneId === zone.id,
                          );
                          const occupied = spaces.filter(
                            (space) => space.status === 'OCCUPIED',
                          ).length;
                          const available = spaces.length - occupied;
                          const rate = spaces.length
                            ? Math.round((occupied / spaces.length) * 100)
                            : 0;

                          return (
                            <div key={zone.id} className='space-y-2'>
                              <div className='flex items-center justify-between gap-3 text-sm'>
                                <span className='truncate font-medium'>
                                  {zone.name}
                                </span>
                                <span className='shrink-0 text-muted-foreground'>
                                  {available} available · {occupied} occupied
                                </span>
                              </div>
                              <div
                                role='progressbar'
                                aria-label={`${zone.name} occupancy`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={rate}
                                className='h-2 overflow-hidden rounded-full bg-muted'
                              >
                                <div
                                  className='h-full rounded-full bg-primary transition-[width]'
                                  style={{ width: `${rate}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className='flex flex-row items-start justify-between gap-4'>
                      <div>
                        <CardTitle>Gate status</CardTitle>
                        <CardDescription>
                          Live status of configured parking gates.
                        </CardDescription>
                      </div>
                      <Link
                        href='/dashboard/gates'
                        className='inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline'
                      >
                        View gates <ArrowUpRight className='size-4' />
                      </Link>
                    </CardHeader>
                    <CardContent className='space-y-4'>
                      <div className='grid grid-cols-2 gap-3'>
                        <div className='rounded-xl border border-border/70 bg-muted/30 p-4'>
                          <p className='text-sm text-muted-foreground'>Open</p>
                          <p className='mt-1 text-2xl font-semibold'>{openGates}</p>
                        </div>
                        <div className='rounded-xl border border-border/70 bg-muted/30 p-4'>
                          <p className='text-sm text-muted-foreground'>Closed</p>
                          <p className='mt-1 text-2xl font-semibold'>{closedGates}</p>
                        </div>
                      </div>
                      {data.gates.length === 0 ? (
                        <EmptyState message='No gates have been added yet.' />
                      ) : (
                        <div className='divide-y'>
                          {data.gates.slice(0, 4).map((gate) => {
                            const zone = data.zones.find(
                              (item) => item.id === gate.zoneId,
                            );
                            return (
                              <div
                                key={gate.id}
                                className='flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0'
                              >
                                <div className='min-w-0'>
                                  <p className='truncate text-sm font-medium'>
                                    {gate.name}
                                  </p>
                                  <p className='truncate text-xs text-muted-foreground'>
                                    {zone?.name ?? 'Unknown zone'} · {gate.location}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                                    !gate.isActive
                                      ? 'bg-muted text-muted-foreground'
                                      : gate.status === 'OPEN'
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                                  }`}
                                >
                                  {!gate.isActive
                                    ? 'Inactive'
                                    : gate.status === 'OPEN'
                                      ? 'Open'
                                      : 'Closed'}
                                </span>
                              </div>
                            );
                          })}
                          {data.gates.length > 4 && (
                            <p className='pt-3 text-xs text-muted-foreground'>
                              And {data.gates.length - 4} more gates
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </section>
              </div>
            )}

            {section === 'actions' && (
              <RoleActions
                data={data}
                disabled={isWorking}
                runAction={runAction}
              />
            )}
            {section === 'users' &&
              (data.user.role === 'SYSTEM_ADMINISTRATOR' ? (
                <UserManagement
                  currentUserId={data.user.id}
                  disabled={isWorking}
                />
              ) : (
                <Alert variant='destructive'>
                  <AlertTitle>Access denied</AlertTitle>
                  <AlertDescription>
                    Only system administrators can manage users.
                  </AlertDescription>
                </Alert>
              ))}
            {section !== 'overview' &&
              section !== 'actions' &&
              section !== 'users' && (
                <DashboardTables
                  data={data}
                  disabled={isWorking}
                  runAction={runAction}
                  section={section}
                />
              )}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
