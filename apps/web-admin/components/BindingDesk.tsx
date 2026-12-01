'use client';

import { Alert, Button, ErrorAlert, TextInput, type PlainFailure } from '@serviceform/ui-ux4g';
import { useState } from 'react';

import { failureFrom, unreachableFailure } from '../lib/failure';

/** SAMPLE_LAB Residence placement binding used by eng seal prove (SF-60). */
const LAB_SEAL_BINDING_ID = '0d15ba00-0002-4000-8000-0d15ba0000d2';

const BINDING_CONTEXT = {
  action: 'work with this service binding',
  subject: 'service binding',
  forbiddenNext:
    'A binding can only be published by a checker who did not make the request. Sign in as a different checker on the Session page.',
};

/**
 * Decision C9 (docs/decisions/C9-bindings-desk-vs-wizard.md): this desk no longer creates draft
 * bindings. A binding must pin all twelve metadata versions by hash, which only the Studio
 * publication path (and later the service wizard, B1) can supply. The desk keeps the checker-side
 * steps that need only a binding id.
 */
export function BindingDesk() {
  const [bindingId, setBindingId] = useState('');
  const [failure, setFailure] = useState<PlainFailure | null>(null);
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('');
  const [labEngSealed, setLabEngSealed] = useState(false);
  const [sealNote, setSealNote] = useState('');

  async function publish() {
    setFailure(null);
    setNotice('');
    if (!bindingId.trim()) {
      setNotice(
        'Enter the id of the binding to publish. Studio shows it after you propose a version.',
      );
      return;
    }
    try {
      const res = await fetch(`/api/platform/tenant-service-bindings/${bindingId.trim()}/publish`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      const body = (await res.json().catch(() => ({}))) as { error_code?: string; status?: string };
      if (!res.ok) {
        setFailure(failureFrom(res.status, body, BINDING_CONTEXT));
        return;
      }
      setStatus(body.status ?? 'PUBLISHED');
    } catch {
      setFailure(unreachableFailure(BINDING_CONTEXT));
    }
  }

  async function proveLabEngSeal() {
    setFailure(null);
    setNotice('');
    setSealNote('');
    const id = bindingId.trim() || LAB_SEAL_BINDING_ID;
    try {
      const res = await fetch(`/api/lab/tsb-seal/${id}/prove`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ catalogue_id: 'IND-SOC-002' }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error_code?: string;
        lab_eng_sealed?: boolean;
        note?: string;
      };
      if (!res.ok) {
        setFailure(
          failureFrom(res.status, body, {
            action: 'prove the lab seal',
            subject: 'service binding',
          }),
        );
        setLabEngSealed(false);
        return;
      }
      setLabEngSealed(body.lab_eng_sealed === true);
      setSealNote(
        body.note ?? 'Lab eng seal only. G6/production tsb_immutability_sealed remains false.',
      );
    } catch {
      setFailure(unreachableFailure({ action: 'prove the lab seal' }));
    }
  }

  return (
    <div>
      <Alert variant="warning" title="Draft bindings are not created on this page">
        A binding must pin every metadata version it uses (service, form, rules, evidence, fee,
        workflow, SLA, access, credential, notification and authorization policy) by content hash.
        This page cannot supply those pins, so it no longer offers to create an empty draft. Create
        the binding from Studio: freeze your form, rules or workflow, then use Propose for
        publication. The guided new-service wizard is planned (design note B1).
      </Alert>
      <TextInput
        id="binding_id"
        name="binding_id"
        label="Binding id"
        hint="The id Studio shows after you propose a version. Used to publish it or prove the lab seal."
        value={bindingId}
        onChange={(e) => setBindingId(e.target.value)}
      />
      {notice ? (
        <Alert variant="warning" title="Check this first">
          {notice}
        </Alert>
      ) : null}
      {failure ? <ErrorAlert failure={failure} /> : null}
      {status ? (
        <Alert variant="info" title="TenantServiceBinding">
          Status: {status}. Applications pin this exact version at draft create; silent repoint is
          forbidden (Constitution #9).
        </Alert>
      ) : null}
      {labEngSealed ? (
        <Alert variant="info" title="Lab eng sealed">
          {sealNote ||
            'SAMPLE_LAB eng seal proven. Not a production G6 seal — owner owns any G6 claim.'}
        </Alert>
      ) : null}
      <Alert variant="warning" title="Maker-checker required">
        Publish needs an APPROVED CMP-051 request from a different principal than the maker.
        In-flight applications keep their pins — silent repoint is forbidden (Constitution #9). Lab
        eng seal ≠ G6 tsb_immutability_sealed, which stays false until owner SF-60.
      </Alert>
      <Button onClick={() => void publish()}>Publish (requires checker approval)</Button>
      <Button variant="outline-primary" onClick={() => void proveLabEngSeal()}>
        Prove lab eng seal
      </Button>
    </div>
  );
}
