import { auth } from '@scmps/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Card, CardContent } from '@/components/ui/card';

async function AuthenticatedDashboardLayout() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login');
  }

  return <DashboardShell />;
}

function DashboardLoading() {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-3xl">
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading your dashboard...
        </CardContent>
      </Card>
    </main>
  );
}

export default function DashboardLayout() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthenticatedDashboardLayout />
    </Suspense>
  );
}
