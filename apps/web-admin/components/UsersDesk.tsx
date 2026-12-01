'use client';

import {
  Alert,
  Button,
  Checkbox,
  ErrorAlert,
  Select,
  TextInput,
  type PlainFailure,
} from '@serviceform/ui-ux4g';
import { useCallback, useEffect, useState } from 'react';

import { failureFrom, unreachableFailure } from '../lib/failure';

const USERS_CONTEXT = {
  action: 'work with tenant users',
  subject: 'user',
  forbiddenNext:
    'Open Session and sign in as the tenant admin (TENANT_ADMIN_STUDIO), or ask a tenant admin to grant you the role.',
};

interface TenantUser {
  user_id: string;
  username: string;
  display_name: string;
  email: string | null;
  enabled: boolean;
  roles: string[];
  tenant_id: string;
}

interface AdapterMeta {
  adapter_mode?: 'SIMULATED' | 'KEYCLOAK';
  simulation?: boolean;
  certified?: boolean;
  g6_issued?: boolean;
  adr_0007_accepted?: boolean;
  error_code?: string;
  message?: string;
}

export function UsersDesk() {
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [adapter, setAdapter] = useState<AdapterMeta | null>(null);
  const [error, setError] = useState<PlainFailure | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [rolePick, setRolePick] = useState('');
  const [assignedRoles, setAssignedRoles] = useState<string[]>([]);

  const load = useCallback(async () => {
    setError(null);
    let metaRes: Response;
    let rolesRes: Response;
    let listRes: Response;
    try {
      [metaRes, rolesRes, listRes] = await Promise.all([
        fetch('/api/platform/admin/tenant-users/meta/adapter', { cache: 'no-store' }),
        fetch('/api/platform/admin/tenant-users/meta/roles', { cache: 'no-store' }),
        fetch('/api/platform/admin/tenant-users', { cache: 'no-store' }),
      ]);
    } catch {
      setError(unreachableFailure(USERS_CONTEXT));
      return;
    }
    if (metaRes.status === 401 || rolesRes.status === 401 || listRes.status === 401) {
      setError(failureFrom(401, {}, USERS_CONTEXT));
      return;
    }
    const meta = (await metaRes.json().catch(() => ({}))) as AdapterMeta;
    if (!metaRes.ok) {
      setError(failureFrom(metaRes.status, meta, USERS_CONTEXT));
      return;
    }
    setAdapter(meta);
    const rolesBody = (await rolesRes.json().catch(() => ({}))) as {
      roles?: string[];
      error_code?: string;
    };
    if (!rolesRes.ok) {
      setError(failureFrom(rolesRes.status, rolesBody, USERS_CONTEXT));
      return;
    }
    setRoles(rolesBody.roles ?? []);
    const listBody = (await listRes.json().catch(() => ({}))) as {
      users?: TenantUser[];
      error_code?: string;
    };
    if (!listRes.ok) {
      setError(failureFrom(listRes.status, listBody, USERS_CONTEXT));
      return;
    }
    setUsers(listBody.users ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function selectUser(user: TenantUser) {
    setSelectedId(user.user_id);
    setUsername(user.username);
    setDisplayName(user.display_name);
    setEmail(user.email ?? '');
    setEnabled(user.enabled);
    setAssignedRoles([...user.roles]);
    setRolePick(user.roles[0] ?? roles[0] ?? '');
    setStatus('');
    setError(null);
  }

  function resetForm() {
    setSelectedId('');
    setUsername('');
    setDisplayName('');
    setEmail('');
    setEnabled(true);
    setAssignedRoles([]);
    setRolePick(roles[0] ?? '');
    setStatus('');
    setError(null);
  }

  async function createUser() {
    setBusy(true);
    setError(null);
    setStatus('');
    try {
      const res = await fetch('/api/platform/admin/tenant-users', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username,
          display_name: displayName,
          email: email || null,
          enabled,
          roles: assignedRoles,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error_code?: string;
        user?: TenantUser;
      };
      if (!res.ok) {
        setError(failureFrom(res.status, body, USERS_CONTEXT));
        return;
      }
      setStatus(`Created user ${body.user?.user_id ?? ''}`);
      await load();
      if (body.user) selectUser(body.user);
    } finally {
      setBusy(false);
    }
  }

  async function updateUser() {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    setStatus('');
    try {
      const res = await fetch(`/api/platform/admin/tenant-users/${selectedId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName,
          email: email || null,
          enabled,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error_code?: string;
        user?: TenantUser;
      };
      if (!res.ok) {
        setError(failureFrom(res.status, body, USERS_CONTEXT));
        return;
      }
      setStatus(`Updated user ${selectedId}`);
      await load();
      if (body.user) selectUser(body.user);
    } finally {
      setBusy(false);
    }
  }

  async function saveRoles() {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    setStatus('');
    try {
      const res = await fetch(`/api/platform/admin/tenant-users/${selectedId}/roles`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ roles: assignedRoles }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error_code?: string;
        user?: TenantUser;
      };
      if (!res.ok) {
        setError(failureFrom(res.status, body, USERS_CONTEXT));
        return;
      }
      setStatus(`Roles updated for ${selectedId}`);
      await load();
      if (body.user) selectUser(body.user);
    } finally {
      setBusy(false);
    }
  }

  function addRole() {
    if (!rolePick || assignedRoles.includes(rolePick)) return;
    setAssignedRoles([...assignedRoles, rolePick]);
  }

  function removeRole(role: string) {
    setAssignedRoles(assignedRoles.filter((r) => r !== role));
  }

  const modeLabel =
    adapter?.adapter_mode === 'KEYCLOAK'
      ? 'KEYCLOAK (Admin REST API — console not embedded)'
      : 'SIMULATED (lab adapter; same Admin BFF contract)';

  return (
    <div className="sf-stack">
      <p className="ux4g-body-m-default">
        Identity admin for this tenant only. Ops are scoped by the signed-in session tenant binding
        (never a client-supplied tenant). Fail-closed authorization; ADR-0007 is not claimed
        accepted.
      </p>
      {adapter ? (
        <Alert variant="info" title="Directory adapter">
          {modeLabel}. simulation={String(adapter.simulation === true)} · adr_0007_accepted=
          {String(adapter.adr_0007_accepted === true)} · production_idp_claimed=false
        </Alert>
      ) : null}
      {error ? <ErrorAlert failure={error} /> : null}
      {status ? (
        <Alert variant="success" title="Users">
          {status}
        </Alert>
      ) : null}

      <div className="sf-actions">
        <Button
          variant="outline-primary"
          disabled={busy}
          onClick={() => {
            void load();
          }}
        >
          Refresh
        </Button>
        <Button variant="text-neutral" disabled={busy} onClick={resetForm}>
          New user
        </Button>
      </div>

      <ul className="sf-list" aria-label="Tenant workforce users">
        {users.length === 0 ? (
          <li className="ux4g-body-m-default">No users in this tenant directory yet.</li>
        ) : (
          users.map((user) => (
            <li key={user.user_id}>
              <button type="button" className="ux4g-text-link-m" onClick={() => selectUser(user)}>
                {user.username} · {user.enabled ? 'enabled' : 'disabled'} · roles{' '}
                {user.roles.length}
              </button>
            </li>
          ))
        )}
      </ul>

      <TextInput
        id="username"
        name="username"
        label="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
        disabled={Boolean(selectedId)}
      />
      <TextInput
        id="display_name"
        name="display_name"
        label="Display name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        required
      />
      <TextInput
        id="email"
        name="email"
        label="Email (optional)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Checkbox
        id="enabled"
        name="enabled"
        label="Enabled"
        checked={enabled}
        onChange={(e) => setEnabled(e.target.checked)}
      />

      <div className="sf-actions">
        {selectedId ? (
          <Button
            disabled={busy}
            onClick={() => {
              void updateUser();
            }}
          >
            Update user
          </Button>
        ) : (
          <Button
            disabled={busy}
            onClick={() => {
              void createUser();
            }}
          >
            Add user
          </Button>
        )}
      </div>

      <Select
        id="role_pick"
        name="role_pick"
        label="Role catalogue"
        value={rolePick}
        onChange={(e) => setRolePick(e.target.value)}
        placeholder="Select a role"
        options={roles.map((r) => ({ value: r, label: r }))}
      />
      <div className="sf-actions">
        <Button variant="outline-primary" disabled={busy || !rolePick} onClick={addRole}>
          Add role to selection
        </Button>
        <Button
          disabled={busy || !selectedId}
          onClick={() => {
            void saveRoles();
          }}
        >
          Assign roles
        </Button>
      </div>
      <ul className="sf-list" aria-label="Selected roles">
        {assignedRoles.length === 0 ? (
          <li className="ux4g-body-m-default">No roles selected.</li>
        ) : (
          assignedRoles.map((role) => (
            <li key={role}>
              {role}{' '}
              <button type="button" className="ux4g-text-link-m" onClick={() => removeRole(role)}>
                Remove
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
