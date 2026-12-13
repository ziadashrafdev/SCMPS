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
              data?.user.role === 'UNIVERSITY_MANAGEMENT'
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
      <SidebarHeader className="gap-3 p-4">
        <div className="flex items-center gap-2 px-2">
          <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <ParkingCircle className="size-4" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold">SCMPS</p>
            <p className="truncate text-xs text-muted-foreground">
              Parking management
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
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
          <SidebarGroupLabel>Records</SidebarGroupLabel>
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
        <div className="flex min-w-0 items-center gap-2 px-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground">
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
            <Badge variant="secondary">{roleLabels[data.user.role]}</Badge>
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
