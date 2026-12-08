'use client';

import { SAMPLE_LAB_PILOT_LGD_STATE_CODE } from '@serviceform/service-templates';
import { Alert, Button, TextInput } from '@serviceform/ui-ux4g';
import { useState } from 'react';

/**
 * SAMPLE_LAB_DUMMY pilot-state overlays: view finalized pilot fee/eligibility/evidence/SLA,
 * edit tenant overlay policy slots, and clone/pull to a new LGD state code (no place names).
 */
export function PilotStateOverlayDesk() {
  const [tenantId, setTenantId] = useState('0d15ba00-0001-4000-8000-0d15ba0000d1');
  const [catalogueId, setCatalogueId] = useState('IND-SOC-003');
  const [bindingId, setBindingId] = useState('');
  const [pilotCode, setPilotCode] = useState<string>(SAMPLE_LAB_PILOT_LGD_STATE_CODE);
  const [states, setStates] = useState<string>(SAMPLE_LAB_PILOT_LGD_STATE_CODE);
  const [districts, setDistricts] = useState('LGD-D-0101\nLGD-D-0102');
  const [municipalities, setMunicipalities] = useState('LGD-U-010101\nLGD-U-010102');
  const [feePaise, setFeePaise] = useState('999');
  const [slaDays, setSlaDays] = useState('15');
  const [eligibility, setEligibility] = useState('');
  const [evidenceJson, setEvidenceJson] = useState('');
  const [cloneTo, setCloneTo] = useState('LGD-S-02');
  const [cloneDistricts, setCloneDistricts] = useState('LGD-D-0201,LGD-D-0202');
  const [cloneMunicipalities, setCloneMunicipalities] = useState('LGD-U-020101,LGD-U-020102');
  const [cloneFeePaise, setCloneFeePaise] = useState('');
  const [cloneSlaDays, setCloneSlaDays] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  async function load() {
    setError('');
    setStatus('');
    const q = new URLSearchParams({ tenant_id: tenantId, catalogue_id: catalogueId });
    const res = await fetch(`/api/lab/tenant-overlays?${q.toString()}`);
    const body = (await res.json()) as {
      error_code?: string;
      message?: string;
      overlay?: {
        tenant_service_binding_id?: string;
        jurisdiction_code?: string;
        jurisdiction?: {
          allowed_states?: string[];
          allowed_districts?: string[];
          allowed_municipalities?: string[];
        };
        fee?: { amount_minor_units?: number };
        service_time?: { processing_days_working?: number };
        eligibility?: { summary?: string };
        evidence?: unknown;
      };
      resolved?: {
        fee?: { amount_minor_units?: number };
        service_time?: { processing_days_working?: number };
        eligibility?: { summary?: string };
        evidence?: unknown;
        pilot_lgd_state_code?: string;
        honesty_stamp?: string;
      };
      pilot?: { lgd_state_code?: string; honesty_stamp?: string };
    };
    if (!res.ok) {
      setError(body.message ?? body.error_code ?? 'SF-SYS-004');
      return;
    }
    const jur = body.overlay?.jurisdiction;
    if (jur?.allowed_states) setStates(jur.allowed_states.join('\n'));
    if (jur?.allowed_districts) setDistricts(jur.allowed_districts.join('\n'));
    if (jur?.allowed_municipalities) setMunicipalities(jur.allowed_municipalities.join('\n'));
    if (body.overlay?.tenant_service_binding_id)
      setBindingId(body.overlay.tenant_service_binding_id);
    const fee = body.overlay?.fee ?? body.resolved?.fee;
    const sla = body.overlay?.service_time ?? body.resolved?.service_time;
    const elig = body.overlay?.eligibility ?? body.resolved?.eligibility;
    const evid = body.overlay?.evidence ?? body.resolved?.evidence;
    if (fee?.amount_minor_units !== undefined) setFeePaise(String(fee.amount_minor_units));
    if (sla?.processing_days_working !== undefined) setSlaDays(String(sla.processing_days_working));
    if (elig?.summary) setEligibility(elig.summary);
    if (evid) setEvidenceJson(JSON.stringify(evid, null, 2));
    if (body.resolved?.pilot_lgd_state_code) setPilotCode(body.resolved.pilot_lgd_state_code);
    else if (body.pilot?.lgd_state_code) setPilotCode(body.pilot.lgd_state_code);
    setStatus(
      body.overlay
        ? `Loaded tenant overlay · ${body.resolved?.honesty_stamp ?? 'SAMPLE_LAB_DUMMY'}`
        : `No overlay yet — showing pilot ${body.pilot?.lgd_state_code ?? SAMPLE_LAB_PILOT_LGD_STATE_CODE} SAMPLE_LAB_DUMMY defaults`,
    );
  }

  async function save() {
    setError('');
    setStatus('');
    let evidence: unknown;
    try {
      evidence = evidenceJson.trim() ? JSON.parse(evidenceJson) : undefined;
    } catch {
      setError('Evidence JSON is invalid');
      return;
    }
    const res = await fetch('/api/lab/tenant-overlays', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tenant_id: tenantId,
        catalogue_id: catalogueId,
        tenant_service_binding_id: bindingId || undefined,
        environment_label: 'SAMPLE_LAB',
        jurisdiction_code: pilotCode || states.split(/\s+/)[0],
        jurisdiction: {
          pilot_state_or_jurisdiction: pilotCode || undefined,
          allowed_states: states,
          allowed_districts: districts,
          allowed_municipalities: municipalities,
        },
        fee: {
          currency: 'INR',
          amount_minor_units: Number(feePaise),
          fee_schedule_ref: `SAMPLE_LAB_DUMMY_FEE_SCHEDULE_${(pilotCode || 'LGD-S-01').replace(/-/g, '_')}`,
        },
        service_time: {
          processing_days_working: Number(slaDays),
          clock_start_event: 'APPLICATION_SUBMITTED',
        },
        eligibility: eligibility
          ? {
              summary: eligibility,
              applicant_scope: `SAMPLE_LAB_DUMMY_APPLICANT_SCOPE_${(pilotCode || 'LGD').replace(/-/g, '_')}`,
              rule_pack_ref: `SAMPLE_LAB_DUMMY_RULES_${(pilotCode || 'LGD').replace(/-/g, '_')}`,
              category_lists: [],
            }
          : undefined,
        evidence,
      }),
    });
    const body = (await res.json()) as { error_code?: string; message?: string };
    if (!res.ok) {
      setError(body.message ?? body.error_code ?? 'SF-SYS-004');
      return;
    }
    setStatus(
      `Saved SAMPLE_LAB_DUMMY fee/eligibility/evidence/SLA + jurisdiction for ${catalogueId} (not statute)`,
    );
  }

  async function clonePilot() {
    setError('');
    setStatus('');
    const res = await fetch('/api/lab/pilot-state-overlays/clone', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        from_lgd_state_code: pilotCode || SAMPLE_LAB_PILOT_LGD_STATE_CODE,
        to_lgd_state_code: cloneTo,
        allowed_districts: cloneDistricts,
        allowed_municipalities: cloneMunicipalities,
        apply_tenant_id: tenantId,
        overwrite: true,
        fee_amount_minor_units: cloneFeePaise ? Number(cloneFeePaise) : undefined,
        processing_days_working: cloneSlaDays ? Number(cloneSlaDays) : undefined,
      }),
    });
    const body = (await res.json()) as {
      error_code?: string;
      message?: string;
      to_lgd_state_code?: string;
      tenant_overlays_written?: number;
      honesty_stamp?: string;
    };
    if (!res.ok) {
      setError(body.message ?? body.error_code ?? 'SF-SYS-004');
      return;
    }
    setPilotCode(body.to_lgd_state_code ?? cloneTo);
    setStatus(
      `Cloned pilot → ${body.to_lgd_state_code}; stamped ${body.tenant_overlays_written ?? 0} tenant overlays. ${body.honesty_stamp ?? ''} Edit rates as needed — still SAMPLE_LAB_DUMMY.`,
    );
  }

  return (
    <div>
      <p className="ux4g-body-m-default">
        Default pilot LGD state code is <strong>{SAMPLE_LAB_PILOT_LGD_STATE_CODE}</strong> (config
        only — no place names). Fee, eligibility, evidence and SLA are SAMPLE_LAB_DUMMY sample
        parameters. Clone to a new LGD code when another state arrives, then modify rates — no new
        backend code.
      </p>
      <TextInput
        id="pilot_tenant"
        name="pilot_tenant"
        label="Tenant id"
        value={tenantId}
        onChange={(e) => setTenantId(e.target.value)}
      />
      <TextInput
        id="pilot_catalogue"
        name="pilot_catalogue"
        label="Catalogue id (e.g. IND-SOC-003)"
        value={catalogueId}
        onChange={(e) => setCatalogueId(e.target.value.toUpperCase())}
      />
      <TextInput
        id="pilot_binding"
        name="pilot_binding"
        label="TenantServiceBinding id (optional)"
        value={bindingId}
        onChange={(e) => setBindingId(e.target.value)}
        optional
      />
      <TextInput
        id="pilot_lgd"
        name="pilot_lgd"
        label="Pilot / jurisdiction LGD state code"
        value={pilotCode}
        onChange={(e) => setPilotCode(e.target.value.toUpperCase())}
      />
      <TextInput
        id="pilot_fee"
        name="pilot_fee"
        label="Fee (paise, SAMPLE_LAB_DUMMY)"
        value={feePaise}
        onChange={(e) => setFeePaise(e.target.value)}
      />
      <TextInput
        id="pilot_sla"
        name="pilot_sla"
        label="SLA processing days (working)"
        value={slaDays}
        onChange={(e) => setSlaDays(e.target.value)}
      />
      <label className="ux4g-label-m-default" htmlFor="pilot_eligibility">
        Eligibility summary (SAMPLE_LAB_DUMMY)
      </label>
      <textarea
        id="pilot_eligibility"
        name="pilot_eligibility"
        className="ux4g-textarea"
        rows={3}
        value={eligibility}
        onChange={(e) => setEligibility(e.target.value)}
      />
      <label className="ux4g-label-m-default" htmlFor="pilot_evidence">
        Evidence checklist JSON (SAMPLE_LAB_DUMMY)
      </label>
      <textarea
        id="pilot_evidence"
        name="pilot_evidence"
        className="ux4g-textarea"
        rows={8}
        value={evidenceJson}
        onChange={(e) => setEvidenceJson(e.target.value)}
      />
      <label className="ux4g-label-m-default" htmlFor="pilot_states">
        Allowed states (LGD codes)
      </label>
      <textarea
        id="pilot_states"
        name="pilot_states"
        className="ux4g-textarea"
        rows={3}
        value={states}
        onChange={(e) => setStates(e.target.value)}
      />
      <label className="ux4g-label-m-default" htmlFor="pilot_districts">
        Allowed districts (LGD codes)
      </label>
      <textarea
        id="pilot_districts"
        name="pilot_districts"
        className="ux4g-textarea"
        rows={3}
        value={districts}
        onChange={(e) => setDistricts(e.target.value)}
      />
      <label className="ux4g-label-m-default" htmlFor="pilot_municipalities">
        Allowed municipalities / ULBs (LGD codes)
      </label>
      <textarea
        id="pilot_municipalities"
        name="pilot_municipalities"
        className="ux4g-textarea"
        rows={3}
        value={municipalities}
        onChange={(e) => setMunicipalities(e.target.value)}
      />
      {error ? (
        <Alert variant="error" title="Pilot overlay failed">
          {error}
        </Alert>
      ) : null}
      {status ? (
        <Alert variant="info" title="Pilot SAMPLE_LAB_DUMMY overlay">
          {status}
        </Alert>
      ) : null}
      <Button variant="outline-primary" onClick={() => void load()}>
        Load pilot / overlay
      </Button>
      <Button onClick={() => void save()}>Save fee / eligibility / evidence / SLA</Button>

      <h2 className="ux4g-heading-l-strong">Clone pilot to a new LGD state</h2>
      <p className="ux4g-body-m-default">
        Pulls the finalized pilot overlay, writes a new pilot file, and stamps this tenant&apos;s
        certificate overlays (Residence skipped). Then change rates / districts as needed.
      </p>
      <TextInput
        id="clone_to"
        name="clone_to"
        label="New LGD state code"
        value={cloneTo}
        onChange={(e) => setCloneTo(e.target.value.toUpperCase())}
      />
      <TextInput
        id="clone_districts"
        name="clone_districts"
        label="New districts (comma-separated LGD codes)"
        value={cloneDistricts}
        onChange={(e) => setCloneDistricts(e.target.value)}
      />
      <TextInput
        id="clone_municipalities"
        name="clone_municipalities"
        label="New municipalities (comma-separated LGD codes)"
        value={cloneMunicipalities}
        onChange={(e) => setCloneMunicipalities(e.target.value)}
      />
      <TextInput
        id="clone_fee"
        name="clone_fee"
        label="Optional fee override (paise)"
        value={cloneFeePaise}
        onChange={(e) => setCloneFeePaise(e.target.value)}
        optional
      />
      <TextInput
        id="clone_sla"
        name="clone_sla"
        label="Optional SLA override (working days)"
        value={cloneSlaDays}
        onChange={(e) => setCloneSlaDays(e.target.value)}
        optional
      />
      <Button variant="outline-primary" onClick={() => void clonePilot()}>
        Clone pilot overlay
      </Button>
    </div>
  );
}
