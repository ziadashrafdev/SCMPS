'use client';

import { usePathname } from 'next/navigation';

import { Dashboard } from './dashboard';
import type { DashboardSection } from './types';

const sections: Record<string, DashboardSection> = {
  '/dashboard': 'overview',
  '/dashboard/actions': 'actions',
  '/dashboard/gates': 'gates',
  '/dashboard/parking-spaces': 'parking-spaces',
  '/dashboard/permit-requests': 'permit-requests',
  '/dashboard/permits': 'permits',
  '/dashboard/users': 'users',
  '/dashboard/vehicles': 'vehicles',
  '/dashboard/violations': 'violations',
};

export function DashboardShell() {
  const pathname = usePathname();
  const section = sections[pathname ?? '/dashboard'] ?? 'overview';

  return <Dashboard section={section} />;
}
