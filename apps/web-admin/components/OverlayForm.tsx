'use client';

import { Alert, Button, Card, TextInput, applyTenantOverlay } from '@serviceform/ui-ux4g';
import { useEffect, useState } from 'react';

export function OverlayForm() {
  const [tenantId, setTenantId] = useState('');
  const [sessionState, setSessionState] = useState<'loading' | 'ready' | 'signed-out'>('loading');
  const [token, setToken] = useState('--ux4g-color-primary-600');
  const [value, setValue] = useState('');
  const [cssText, setCssText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const res = await fetch('/api/session', { cache: 'no-store' });
        const body = (await res.json()) as { tenant_id?: string | null };
        if (!live) return;
        if (res.ok && body.tenant_id) {
          setTenantId(body.tenant_id);
          setSessionState('ready');
        } else {
          setSessionState('signed-out');
        }
      } catch {
        if (live) setSessionState('signed-out');
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  function apply() {
    setError('');
    if (!tenantId) {
      setError(
        'Sign in on the Session page first. The overlay is applied to your own organisation.',
      );
      return;
    }
    try {
      const overlay = applyTenantOverlay({ tenantId, tokens: { [token]: value } });
      setCssText(overlay.cssText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'overlay refused');
      setCssText('');
    }
  }

  return (
    <Card title="Tenant branding overlay">
      <p className="ux4g-body-m-default">
        Branding is a validated UX4G token overlay scoped to data-tenant-id. Arbitrary CSS is
        refused.
      </p>
      <p className="ux4g-body-m-default" aria-live="polite">
        {sessionState === 'ready'
          ? 'Organisation: taken from your signed-in session. You cannot type another tenant.'
          : sessionState === 'loading'
            ? 'Reading your session…'
            : 'You are not signed in. Open the Session page to sign in as a tenant admin.'}
      </p>
      <TextInput
        id="overlay_token"
        name="overlay_token"
        label="Allowlisted token"
        value={token}
        onChange={(e) => setToken(e.target.value)}
      />
      <TextInput
        id="overlay_value"
        name="overlay_value"
        label="Hex value"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {error ? (
        <Alert variant="error" title="Overlay refused">
          {error}
        </Alert>
      ) : null}
      {cssText ? (
        <Alert variant="success" title="Scoped CSS">
          {cssText}
        </Alert>
      ) : null}
      <Button disabled={sessionState !== 'ready'} onClick={apply}>
        Preview overlay
      </Button>
    </Card>
  );
}
