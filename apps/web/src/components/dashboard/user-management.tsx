'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { dashboardApi } from './api';
import { EmptyState } from './empty-state';
import type { ManagedUser, UserRole } from './types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const userRoles: { value: UserRole; label: string }[] = [
  { value: 'CAMPUS_MEMBER', label: 'Campus member' },
  { value: 'PARKING_ADMINISTRATOR', label: 'Parking administrator' },
  { value: 'SECURITY_OFFICER', label: 'Security officer' },
  { value: 'SYSTEM_ADMINISTRATOR', label: 'System administrator' },
  { value: 'UNIVERSITY_MANAGEMENT', label: 'University management' },
];

function isEnabled(user: ManagedUser) {
  return user.isActive && !user.banned;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date(value),
  );
}

export function UserManagement({
  currentUserId,
  disabled,
}: {
  currentUserId: string;
  disabled: boolean;
}) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [workingUserId, setWorkingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    dashboardApi
      .listUsers()
      .then(({ users: results }) => {
        if (active) setUsers(results);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load users.',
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

  async function updateUser(
    user: ManagedUser,
    changes: { role?: UserRole; isActive?: boolean },
  ) {
    setWorkingUserId(user.id);
    setError(null);

    try {
      const { user: updatedUser } = await dashboardApi.updateUser(
        user.id,
        changes,
      );
      setUsers((current) =>
        current.map((item) => (item.id === updatedUser.id ? updatedUser : item)),
      );
      toast.success(`${updatedUser.name}'s account was updated.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update this account.',
      );
    } finally {
      setWorkingUserId(null);
    }
  }

  async function removeUser(user: ManagedUser) {
    if (
      !window.confirm(
        `Permanently delete ${user.name} (${user.email})? Historical parking records will be retained without the user's account details.`,
      )
    ) {
      return;
    }

    setWorkingUserId(user.id);
    setError(null);
    try {
      await dashboardApi.deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      toast.success(`${user.name}'s account was deleted.`);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this account.',
      );
    } finally {
      setWorkingUserId(null);
    }
  }

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredUsers = users.filter((user) =>
    [
      user.name,
      user.email,
      user.universityId ?? '',
      user.role,
      isEnabled(user) ? 'active enabled' : 'disabled inactive',
      user.createdAt,
    ]
      .join(' ')
      .toLocaleLowerCase()
      .includes(normalizedSearch),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>
          Manage user roles and account access. Your own account cannot be
          changed here.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          aria-label="Search users"
          placeholder="Search by name, email, or university ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Unable to manage users</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading users...</p>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            message={
              users.length === 0 ? 'No users found.' : 'No matching users.'
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>University ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Access</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                const isSelf = user.id === currentUserId;
                const isWorking = workingUserId === user.id;
                const enabled = isEnabled(user);

                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.universityId ?? '—'}</TableCell>
                    <TableCell>
                      <Select
                        value={user.role}
                        onValueChange={(value) => {
                          const role = userRoles.find(
                            (option) => option.value === value,
                          )?.value;
                          if (role && role !== user.role) {
                            void updateUser(user, { role });
                          }
                        }}
                        disabled={disabled || isWorking || isSelf}
                      >
                        <SelectTrigger
                          id={`user-role-${user.id}`}
                          aria-label={`Role for ${user.name}`}
                        >
                          <SelectValue>
                            {userRoles.find(
                              (option) => option.value === user.role,
                            )?.label ?? 'Select a role'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {userRoles.map((role) => (
                            <SelectItem key={role.value} value={role.value}>
                              {role.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant={enabled ? 'default' : 'secondary'}>
                        {enabled ? 'Active' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(user.createdAt)}</TableCell>
                    <TableCell>
                      {isSelf ? (
                        'Current account'
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={enabled ? 'outline' : 'default'}
                            disabled={disabled || isWorking}
                            onClick={() =>
                              void updateUser(user, { isActive: !enabled })
                            }
                          >
                            {enabled ? 'Disable' : 'Enable'}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={disabled || isWorking}
                            onClick={() => void removeUser(user)}
                          >
                            <Trash2 aria-hidden="true" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
