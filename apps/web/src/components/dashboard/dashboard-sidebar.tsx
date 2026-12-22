'use client';

import {
  BadgeCheck,
  CarFront,
  ClipboardList,
  DoorOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  ParkingCircle,
  Plus,
  Shield,
  TriangleAlert,
  Users,
} from 'lucide-react';
import Link from 'next/link';

import type { DashboardData, DashboardSection, UserRole } from './types';
import { Badge } from '@/components/ui/badge';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';

type DashboardSidebarProps = {
  data: DashboardData | null;
  disabled: boolean;
  onSignOut: () => void;
  activeSection: DashboardSection;
};

const roleLabels: Record<UserRole, string> = {
  CAMPUS_MEMBER: 'Campus member',
  PARKING_ADMINISTRATOR: 'Parking administrator',
  SECURITY_OFFICER: 'Security officer',
  SYSTEM_ADMINISTRATOR: 'System administrator',
  UNIVERSITY_MANAGEMENT: 'University management',
};

function NavigationLink({
  id,
  href,
  label,
  icon: Icon,
  count,
  isActive,
}: {
  id: string;
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
  isActive: boolean;
}) {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        data-nav-section={id}
        className='mx-1 h-10 rounded-xl px-3 data-active:bg-gradient-to-r data-active:from-sidebar-primary data-active:to-sidebar-primary/75 data-active:font-semibold data-active:text-sidebar-primary-foreground data-active:shadow-md data-active:shadow-sidebar-primary/20'
        render={<Link href={href} />}
        onClick={() => {
          if (isMobile) setOpenMobile(false);
        }}
      >
        <Icon />
        <span>{label}</span>
      </SidebarMenuButton>
      {count !== undefined && count > 0 && (
        <SidebarMenuBadge>{count}</SidebarMenuBadge>
      )}
    </SidebarMenuItem>
  );
}

export function DashboardSidebar({
  data,
  disabled,
  onSignOut,
  activeSection,
}: DashboardSidebarProps) {
  const canViewRequests =
    data !== null &&
    (data.user.role === 'CAMPUS_MEMBER' ||
      data.user.role === 'PARKING_ADMINISTRATOR' ||
      data.user.role === 'UNIVERSITY_MANAGEMENT');
  const hasActions =
    data !== null &&
    (data.user.role === 'CAMPUS_MEMBER' ||
      data.user.role === 'SECURITY_OFFICER');
  const pendingRequests =
    data?.requests.filter((request) => request.status === 'PENDING').length ?? 0;
  const pendingViolations =
    data?.violations.filter(
      ({ violation }) => violation.status === 'PENDING',
    ).length ?? 0;
  const navItems = [
    {
      id: 'overview',
      href: '/dashboard',
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      id: 'parking-spaces',
      href: '/dashboard/parking-spaces',
      label: 'Parking spaces',
      icon: ParkingCircle,
    },
    {
      id: 'gates',
      href: '/dashboard/gates',
      label: 'Gates',
      icon: DoorOpen,
    },
    {
      id: 'vehicles',
      href: '/dashboard/vehicles',
      label: 'Vehicles',
      icon: CarFront,
    },
    {
      id: 'permits',
      href: '/dashboard/permits',
      label: 'Permits',
      icon: BadgeCheck,
    },
    ...(canViewRequests
      ? [
          {
            id: 'permit-requests',
            href: '/dashboard/permit-requests',
            label: 'Permit requests',
            icon: ClipboardList,
            count:
              data?.user.role === 'UNIVERSITY_MANAGEMENT' ||
              data?.user.role === 'PARKING_ADMINISTRATOR'
                ? pendingRequests
                : undefined,
          },
        ]
      : []),
    {
      id: 'violations',
      href: '/dashboard/violations',
      label: 'Violations',
      icon: TriangleAlert,
      count:
        data?.user.role === 'PARKING_ADMINISTRATOR' ||
        data?.user.role === 'SYSTEM_ADMINISTRATOR'
          ? pendingViolations
          : undefined,
    },
    ...(hasActions
      ? [
          {
            id: 'actions',
            href: '/dashboard/actions',
            label: 'Quick actions',
            icon: Plus,
          },
        ]
      : []),
    ...(data?.user.role === 'SYSTEM_ADMINISTRATOR'
      ? [
          {
            id: 'users',
            href: '/dashboard/users',
            label: 'Users',
            icon: Users,
          },
        ]
      : []),
  ];

  const workspaceItems = navItems.filter(
    (item) =>
      item.id === 'overview' ||
      item.id === 'parking-spaces' ||
      item.id === 'gates',
  );
  const recordItems = navItems.filter(
    (item) => !workspaceItems.includes(item),
  );

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="gap-3 p-5">
        <div className="flex items-center gap-3 px-1">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sidebar-primary to-sidebar-primary/75 text-sidebar-primary-foreground shadow-md shadow-sidebar-primary/20">
            <ParkingCircle className="size-5" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-bold tracking-tight">SCMPS</p>
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Campus mobility
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="gap-1 px-2">
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em]">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {workspaceItems.map((item) => (
                <NavigationLink
                  key={item.id}
                  {...item}
                  isActive={activeSection === item.id}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em]">
            Records
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {recordItems.map((item) => (
                <NavigationLink
                  key={item.id}
                  {...item}
                  isActive={activeSection === item.id}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="gap-3 p-3">
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-sidebar-border/70 bg-background/70 p-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent text-sidebar-accent-foreground">
            {data?.user.role === 'CAMPUS_MEMBER' ? (
              <GraduationCap className="size-4" />
            ) : (
              <Shield className="size-4" />
            )}
          </div>
          {data ? (
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-sm font-medium">{data.user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {data.user.email}
              </p>
            </div>
          ) : (
            <div className="flex-1 space-y-2 group-data-[collapsible=icon]:hidden">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          )}
        </div>
        {data && (
          <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:hidden">
            <Badge
              variant="secondary"
              className="max-w-full truncate rounded-full px-2.5 py-1 text-[10px] font-medium"
            >
              {roleLabels[data.user.role]}
            </Badge>
          </div>
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              disabled={disabled}
              onClick={onSignOut}
              tooltip="Sign out"
            >
              <LogOut />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
