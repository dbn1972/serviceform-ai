'use client';

import { Alert, Button, Card } from '@serviceform/ui-ux4g';
import { useCallback, useEffect, useRef, useState } from 'react';
import { officerNoteFromInstructionRef } from '@serviceform/m10-sample-lab/deficiency-catalogue';
import {
  DESK_LABELS,
  deskActionsForView,
  deskCanRaiseDeficiency,
  stillWithScrutinyNotice,
} from '../lib/portal/desk';
import { DecisionActions } from './review/DecisionActions';
import { EvidenceViewer, type EvidenceListItem } from './review/EvidenceViewer';
import { OverrideConfirm } from './review/OverrideConfirm';
import { RaiseDeficiencyForm } from './review/RaiseDeficiencyForm';
import { RejectConfirm } from './review/RejectConfirm';
import { RuleOutcomeCard } from './review/RuleOutcomeCard';
import { SubmittedAnswers } from './review/SubmittedAnswers';
import type { RuleOutcomePayload } from '../lib/portal/rule-view';
import {
  clockStatusLabel,
  pauseReasonLabel,
  SAMPLE_LAB_SLA_CATALOGUE,
} from '@serviceform/m10-sample-lab/sla-catalogue';
import {
  auditTrailDepth,
  shortCorrelationId,
  transitionCommandLabel,
  transitionSummary,
  type CaseTransitionView,
} from '../lib/portal/audit-view';
import { isFourEyesOverrideRequired } from '../lib/portal/four-eyes-view';
import {
  buildRaisePayload,
  decideBlockedByOpenDeficiency,
  defaultItemTicks,
  deficiencyLoopPhase,
  deficiencyLoopPhaseLabel,
  deficiencyTimeline,
} from '../lib/portal/deficiency-view';
import { orderedCasePins, pinIntegrityCue, type CasePinGraph } from '../lib/portal/pin-view';
import {
  hasSlaBreach,
  hasSlaWarning,
  slaBreachSummary,
  slaStatusTag,
  type SlaClockView,
} from '../lib/portal/sla-view';
import { humanStatusLabel, statusChrome, statusTagClass } from '../lib/portal/status-view';

type App = {
  id: string;
  status: string;
  platform_state: string;
  catalogue_id?: string;
  pins?: CasePinGraph;
  pin_graph_hash?: string;
  silent_repoint_forbidden?: boolean;
  applicant_name?: string;
  applicant_mobile?: string;
  residence_duration_months?: number;
  purpose_of_certificate?: string;
  evidence_type?: string;
  evidence_file_name?: string;
  residence_address?: {
    house_no_or_name: string;
    locality: string;
    district: string;
    state_code: string;
    pincode: string;
  };
  credential_id?: string;
  rejection_reason?: string;
  rejection_reason_code?: string;
  answers?: Record<string, unknown>;
  digilocker?: { mode: string; status: string; provider_transaction_ref?: string };
  issuance_error?: { error_code: string; step: string };
};

type Task = {
  task_id: string;
  application_id: string;
  workflow_node_id?: string;
  task_state: string;
  assignment: { role_code: string; claimed_principal_id?: string };
};

type Catalogue = {
  reasons: {
    reason_code: string;
    label: string;
    notice_code: string;
    instruction_ref: string;
    default_item_codes: string[];
  }[];
  item_codes: { item_code: string; label: string }[];
  close_reason_codes: { close_reason_code: string; label: string }[];
};

type DeficiencyNotice = {
  deficiency_id: string;
  status: string;
  reason_code: string;
  notice_code: string;
  items: { item_code: string; required: boolean; item_status: string }[];
  instruction_ref?: string;
  opened_at?: string | null;
  response_due_at?: string | null;
  responded_at: string | null;
  closed_at: string | null;
};

const AWAITING_ISSUE = ['APPROVED', 'SIGNING_PENDING'];
const CAN_RAISE = ['SUBMITTED', 'RECEIVED', 'UNDER_SCRUTINY'];

function statusTag(status: string): string {
  return statusTagClass(status);
}

function itemLabel(catalogue: Catalogue | null, code: string): string {
  return catalogue?.item_codes.find((i) => i.item_code === code)?.label ?? code;
}

function reasonLabel(catalogue: Catalogue | null, code: string): string {
  return catalogue?.reasons.find((r) => r.reason_code === code)?.label ?? code;
}

export function ApplicationReview({ id }: { id: string }) {
  const [app, setApp] = useState<App | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [deficiencies, setDeficiencies] = useState<DeficiencyNotice[]>([]);
  const [slaClocks, setSlaClocks] = useState<SlaClockView[]>([]);
  const [slaMounted, setSlaMounted] = useState(false);
  const [transitions, setTransitions] = useState<CaseTransitionView[]>([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [raising, setRaising] = useState(false);
  const [reasonCode, setReasonCode] = useState('');
  const [itemCodes, setItemCodes] = useState<string[]>([]);
  const [noteToCitizen, setNoteToCitizen] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectConfirmed, setRejectConfirmed] = useState(false);
  /** C1: same-person decision under OVERRIDE mode — catalogue override_reason_code. */
  const [overriding, setOverriding] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideAction, setOverrideAction] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [sessionRoles, setSessionRoles] = useState<string[]>([]);
  const [evidence, setEvidence] = useState<EvidenceListItem[]>([]);
  const [evidenceLoaded, setEvidenceLoaded] = useState(false);
  const [ruleOutcome, setRuleOutcome] = useState<RuleOutcomePayload | null>(null);
  const [busy, setBusy] = useState(false);
  const raiseDefaultsApplied = useRef(false);

  const load = useCallback(async () => {
    // Sequential: app (with task) first; deficiencies/SLA/audit only after success so an IDOR
    // 404 never leaves an unread body holding Playwright networkidle open.
    const appRes = await fetch(`/api/portal/applications/${id}`);
    const appBody = (await appRes.json().catch(() => ({}))) as {
      application?: App;
      task?: Task | null;
      message?: string;
    };
    if (!appRes.ok || !appBody.application) {
      setError(appBody.message ?? 'Application not found');
      setDeficiencies([]);
      setSlaClocks([]);
      setSlaMounted(false);
      setTransitions([]);
      setTask(null);
      return;
    }
    setApp(appBody.application);
    setTask(appBody.task ?? null);
    const defRes = await fetch(`/api/portal/applications/${id}/deficiencies`);
    if (!defRes.ok) {
      setDeficiencies([]);
    } else {
      const defBody = (await defRes.json().catch(() => ({}))) as {
        deficiencies?: DeficiencyNotice[];
        catalogue?: Catalogue;
      };
      setDeficiencies(defBody.deficiencies ?? []);
      if (defBody.catalogue) {
        const loadedCatalogue = defBody.catalogue;
        setCatalogue(loadedCatalogue);
        const first = loadedCatalogue.reasons[0];
        if (first && !raiseDefaultsApplied.current) {
          raiseDefaultsApplied.current = true;
          setReasonCode(first.reason_code);
          setItemCodes(defaultItemTicks(loadedCatalogue, first.reason_code));
        }
      }
    }
    const slaRes = await fetch(`/api/portal/applications/${id}/sla`);
    if (!slaRes.ok) {
      setSlaClocks([]);
      setSlaMounted(false);
    } else {
      const slaBody = (await slaRes.json().catch(() => ({}))) as {
        clocks?: SlaClockView[];
        mounted?: boolean;
      };
      setSlaClocks(slaBody.clocks ?? []);
      setSlaMounted(slaBody.mounted === true);
    }
    const auditRes = await fetch(`/api/portal/applications/${id}/transitions`);
    if (!auditRes.ok) {
      setTransitions([]);
      return;
    }
    const auditBody = (await auditRes.json().catch(() => ({}))) as {
      transitions?: CaseTransitionView[];
    };
    setTransitions(auditBody.transitions ?? []);
    const evidenceRes = await fetch(`/api/portal/applications/${id}/evidence`);
    if (evidenceRes.ok) {
      const evidenceBody = (await evidenceRes.json().catch(() => ({}))) as {
        items?: EvidenceListItem[];
      };
      setEvidence(evidenceBody.items ?? []);
    } else {
      setEvidence([]);
    }
    setEvidenceLoaded(true);
    const ruleRes = await fetch(`/api/portal/applications/${id}/rule-outcome`);
    setRuleOutcome(
      ruleRes.ok ? ((await ruleRes.json().catch(() => null)) as RuleOutcomePayload) : null,
    );
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void fetch('/api/portal/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { roles?: unknown } | null) => {
        setSessionRoles(
          Array.isArray(body?.roles)
            ? body.roles.filter((r): r is string => typeof r === 'string')
            : [],
        );
      })
      .catch(() => setSessionRoles([]));
  }, []);

  function onReasonChange(next: string) {
    setReasonCode(next);
    if (catalogue) setItemCodes(defaultItemTicks(catalogue, next));
  }

  function toggleItem(code: string) {
    setItemCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  async function act(
    action: 'APPROVE' | 'REJECT' | 'ISSUE' | 'FORWARD',
    opts: { overrideReasonCode?: string } = {},
  ) {
    if (action === 'REJECT' && (!rejectReason || !rejectConfirmed)) {
      setError('Choose a rejection reason and confirm before rejecting');
      return;
    }
    if ((action === 'APPROVE' || action === 'REJECT') && overriding && !opts.overrideReasonCode) {
      setError('Choose a four-eyes override reason before continuing');
      return;
    }
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/applications/${id}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action,
          ...(task?.task_id ? { task_id: task.task_id } : {}),
          ...(action === 'REJECT' ? { reason_code: rejectReason, confirmed: rejectConfirmed } : {}),
          ...(opts.overrideReasonCode ? { override_reason_code: opts.overrideReasonCode } : {}),
        }),
      });
      const body = (await res.json()) as {
        error_code?: string;
        message?: string;
        details?: { code?: string; pointer?: string }[];
        application?: App;
        task?: Task | null;
      };
      if (!res.ok) {
        if ((action === 'APPROVE' || action === 'REJECT') && isFourEyesOverrideRequired(body)) {
          setOverrideAction(action);
          setOverriding(true);
          setError(
            'Four-eyes override required: choose a published override reason (same officer forwarded scrutiny).',
          );
          return;
        }
        setError(body.message ?? body.error_code ?? 'The decision could not be recorded');
        return;
      }
      const next = body.application;
      if (next) setApp(next);
      setTask(body.task ?? null);
      if (action === 'FORWARD') {
        setInfo('Forwarded to the approving desk. Temporal sequences the next HUMAN_TASK by role.');
        return;
      }
      if (action === 'REJECT') {
        setRejecting(false);
        setRejectConfirmed(false);
        setOverriding(false);
        setOverrideReason('');
        setOverrideAction(null);
        setInfo(
          opts.overrideReasonCode
            ? `Rejected with four-eyes override (${opts.overrideReasonCode}). Decision audited as OVERRIDE.`
            : 'Rejected. Your decision and reason are recorded on the case as a human decision.',
        );
        await load();
        return;
      }
      setOverriding(false);
      setOverrideReason('');
      setOverrideAction(null);
      const decision = opts.overrideReasonCode
        ? `Approved with four-eyes override (${opts.overrideReasonCode}). Decision audited as OVERRIDE. `
        : action === 'APPROVE'
          ? 'Approved. Your decision is recorded on the case as a human decision. '
          : '';
      setInfo(
        next?.issuance_error
          ? `${decision}Issuance did not complete (${next.issuance_error.step}: ${next.issuance_error.error_code}); you can retry it.`
          : next?.digilocker?.status === 'PUBLISHED'
            ? `${decision}Certificate issued and published to DigiLocker (SIMULATED).`
            : `${decision}Certificate issued; DigiLocker publish is ${next?.digilocker?.status ?? 'pending'}.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function raiseDeficiency() {
    setError('');
    setInfo('');
    const built = catalogue
      ? buildRaisePayload({ catalogue, reasonCode, ticked: itemCodes, note: noteToCitizen })
      : null;
    if (!built || !built.ok) {
      setError(built?.message ?? 'Choose a reason and at least one document to request');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/applications/${id}/deficiencies`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(built.payload),
      });
      const body = (await res.json()) as {
        message?: string;
        error_code?: string;
        application?: App;
        deficiency?: DeficiencyNotice;
      };
      if (!res.ok) {
        setError(body.message ?? body.error_code ?? 'Could not raise deficiency');
        return;
      }
      if (body.application) setApp(body.application);
      setRaising(false);
      setNoteToCitizen('');
      setInfo(
        'Deficiency raised. The case is now DEFICIENCY_RAISED / ACTION_REQUIRED for the citizen.',
      );
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function closeOpenDeficiency(deficiencyId: string) {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await fetch(`/api/portal/applications/${id}/deficiencies`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'CLOSE',
          deficiency_id: deficiencyId,
          close_reason_code: catalogue?.close_reason_codes[0]?.close_reason_code,
        }),
      });
      const body = (await res.json()) as {
        message?: string;
        error_code?: string;
        application?: App;
      };
      if (!res.ok) {
        setError(body.message ?? body.error_code ?? 'Could not close deficiency');
        return;
      }
      if (body.application) setApp(body.application);
      setInfo('Deficiency notice closed.');
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!app && !error) return <p className="ux4g-body-m-default">Loading…</p>;
  if (error && !app) {
    return (
      <Alert variant="error" title="Not found">
        {error}
      </Alert>
    );
  }
  if (!app) return null;

  const taskRoleCode = task?.assignment.role_code ?? null;
  const actions = deskActionsForView({ taskRoleCode, sessionRoles });
  const roleAllowsRaise = deskCanRaiseDeficiency({ taskRoleCode, sessionRoles });
  const openNotice = deficiencies.find((d) => d.status === 'OPEN');
  const responseNotice = deficiencies.find((d) => d.status === 'RESPONSE_RECEIVED');
  const decideBlock = decideBlockedByOpenDeficiency(deficiencies);
  const pinCue = pinIntegrityCue(app);
  const breachSummary = slaBreachSummary(slaClocks);
  const auditDepth = auditTrailDepth(transitions);
  const scrutinyNotice = stillWithScrutinyNotice({
    platformState: app.platform_state,
    taskRoleCode,
    sessionRoles,
  });
  const canRaise =
    CAN_RAISE.includes(app.platform_state) &&
    !openNotice &&
    !raising &&
    !rejecting &&
    !overriding &&
    roleAllowsRaise &&
    Boolean(catalogue);
  // C2: approving actions only when DECISION_PENDING (or FORWARD from scrutiny desk).
  const canDecide =
    !decideBlock.blocked &&
    !raising &&
    !rejecting &&
    !overriding &&
    (actions.includes('FORWARD') ||
      (app.platform_state === 'DECISION_PENDING' &&
        (actions.includes('APPROVE') || actions.includes('REJECT'))));

  return (
    <div className="sf-section">
      <Card
        title="Review application"
        subtitle="Decide this case from your assigned desk"
        footer={
          canDecide ? (
            <DecisionActions
              actions={actions}
              canRaise={canRaise}
              busy={busy}
              onForward={() => void act('FORWARD')}
              onApprove={() => void act('APPROVE')}
              onReject={() => {
                setError('');
                setRejecting(true);
              }}
              onRaise={() => setRaising(true)}
            />
          ) : AWAITING_ISSUE.includes(app.platform_state) ? (
            <div className="sf-actions">
              <Button variant="outline-primary" disabled={busy} onClick={() => void act('ISSUE')}>
                Retry issuance
              </Button>
            </div>
          ) : canRaise ? (
            <DecisionActions
              actions={[]}
              canRaise
              busy={busy}
              onForward={() => undefined}
              onApprove={() => undefined}
              onReject={() => undefined}
              onRaise={() => setRaising(true)}
            />
          ) : null
        }
      >
        <Alert variant="warning" title="Sample lab — simulated issuance">
          Desks follow Studio workflow task assignments (never named officers). After final
          approval, the platform signs and issues the certificate and publishes it to DigiLocker
          using simulated connectors. This environment is not production-certified.
        </Alert>

        {scrutinyNotice ? (
          <Alert variant="info" title="Still with scrutiny">
            {scrutinyNotice}
          </Alert>
        ) : null}

        {decideBlock.blocked ? (
          <Alert variant="error" title="Decide blocked — open deficiency">
            {decideBlock.open_count === 1
              ? 'One deficiency notice is OPEN. Close it only after the citizen responds; APPROVE / REJECT stay disabled while OPEN.'
              : `${decideBlock.open_count} deficiency notices are OPEN. APPROVE / REJECT stay disabled until each OPEN notice is closed after citizen response.`}
          </Alert>
        ) : null}

        {hasSlaBreach(slaClocks) && breachSummary ? (
          <Alert variant="error" title="SLA breach">
            {breachSummary}. Escalation follows the pinned SLA policy.
          </Alert>
        ) : hasSlaWarning(slaClocks) ? (
          <Alert variant="warning" title="SLA warning emitted">
            A warning was emitted before the deadline on at least one clock. Review remaining
            working time against the pinned SLA policy.
          </Alert>
        ) : null}

        <div className="sf-meta-row">
          {(() => {
            const chrome = statusChrome(app.status, app.platform_state);
            return (
              <>
                <span className={chrome.primary.tagClass} title={chrome.primary.title}>
                  {chrome.primary.label}
                </span>
                {chrome.platformDiff ? (
                  <span className={chrome.platformDiff.tagClass} title={chrome.platformDiff.title}>
                    {chrome.platformDiff.label}
                  </span>
                ) : null}
              </>
            );
          })()}
          {task ? (
            <span className="ux4g-tag-tonal-primary">
              {DESK_LABELS[task.assignment.role_code] ?? task.assignment.role_code}
            </span>
          ) : (
            <span className="ux4g-tag-tonal-neutral">No open desk task</span>
          )}
          {app.digilocker ? (
            <>
              <span className="ux4g-tag-tonal-neutral">DigiLocker · {app.digilocker.status}</span>
              <span className="ux4g-tag-outline-warning">{app.digilocker.mode}</span>
            </>
          ) : null}
        </div>

        <details className="sf-stack">
          <summary className="ux4g-body-s-default">Technical details</summary>
          <div className="sf-meta-row">
            {task?.task_state ? (
              <span className="ux4g-tag-tonal-neutral">{task.task_state}</span>
            ) : null}
            {task?.workflow_node_id ? (
              <span className="ux4g-tag-outline-neutral">{task.workflow_node_id}</span>
            ) : null}
            {app.platform_state !== app.status ? (
              <span className="ux4g-tag-outline-neutral">{app.platform_state}</span>
            ) : null}
          </div>
        </details>

        <dl className="sf-dl">
          {app.catalogue_id ? (
            <>
              <dt>Catalogue</dt>
              <dd>{app.catalogue_id}</dd>
            </>
          ) : null}
          <dt>Applicant</dt>
          <dd>
            {app.applicant_name}
            {app.applicant_mobile ? ` · ${app.applicant_mobile}` : ''}
          </dd>
          <dt>Address</dt>
          <dd>
            {app.residence_address
              ? `${app.residence_address.house_no_or_name}, ${app.residence_address.locality}, ${app.residence_address.district}, ${app.residence_address.state_code} ${app.residence_address.pincode}`
              : '—'}
          </dd>
          <dt>Residence</dt>
          <dd>{app.residence_duration_months ?? '—'} months</dd>
          <dt>Evidence</dt>
          <dd>
            {app.evidence_type}
            {app.evidence_file_name ? ` · ${app.evidence_file_name}` : ''}
          </dd>
          <dt>Purpose</dt>
          <dd>{app.purpose_of_certificate ?? '—'}</dd>
          {app.credential_id ? (
            <>
              <dt>Credential</dt>
              <dd>{app.credential_id}</dd>
            </>
          ) : null}
          {app.digilocker?.provider_transaction_ref ? (
            <>
              <dt>DigiLocker ref</dt>
              <dd>{app.digilocker.provider_transaction_ref}</dd>
            </>
          ) : null}
        </dl>

        {app.rejection_reason ? (
          <Alert variant="error" title="Rejection">
            {app.rejection_reason}
            {app.rejection_reason_code ? ` (${app.rejection_reason_code})` : ''}
          </Alert>
        ) : null}
        {info ? (
          <Alert variant="success" title="Decision recorded">
            {info}
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="error" title="Action failed">
            {error}
          </Alert>
        ) : null}
      </Card>

      {rejecting ? (
        <RejectConfirm
          reasonCode={rejectReason}
          confirmed={rejectConfirmed}
          busy={busy}
          onReasonChange={setRejectReason}
          onConfirmChange={setRejectConfirmed}
          onSubmit={() => void act('REJECT')}
          onCancel={() => {
            setRejecting(false);
            setRejectConfirmed(false);
            setRejectReason('');
          }}
        />
      ) : null}

      {overriding && overrideAction ? (
        <OverrideConfirm
          reasonCode={overrideReason}
          busy={busy}
          decisionLabel={overrideAction === 'REJECT' ? 'Reject' : 'Approve'}
          onReasonChange={setOverrideReason}
          onSubmit={() => void act(overrideAction, { overrideReasonCode: overrideReason })}
          onCancel={() => {
            setOverriding(false);
            setOverrideReason('');
            setOverrideAction(null);
            setError('');
          }}
        />
      ) : null}

      {raising && catalogue ? (
        <RaiseDeficiencyForm
          catalogue={catalogue}
          reasonCode={reasonCode}
          itemCodes={itemCodes}
          note={noteToCitizen}
          busy={busy}
          onReasonChange={onReasonChange}
          onToggleItem={toggleItem}
          onNoteChange={setNoteToCitizen}
          onSubmit={() => void raiseDeficiency()}
          onCancel={() => setRaising(false)}
        />
      ) : null}

      <SubmittedAnswers answers={app.answers} />

      <RuleOutcomeCard outcome={ruleOutcome} />

      <EvidenceViewer items={evidence} loaded={evidenceLoaded} />

      {app.pins ? (
        <Card
          title="Pinned versions (TSB)"
          subtitle="Constitution #9 · SF-CON-VERSION-PINNING · silent repoint forbidden"
        >
          <Alert variant="info" title="Immutable for this case">
            This application executes only against the published pin graph below. A new binding
            version never moves an in-flight case. Sample lab — not production-certified.
          </Alert>
          <div className="sf-meta-row">
            <span className="ux4g-tag-tonal-success">silent_repoint_forbidden</span>
            {pinCue.required_pins_complete ? (
              <span className="ux4g-tag-tonal-success">required pins complete</span>
            ) : (
              <span className="ux4g-tag-tonal-warning">required pins incomplete</span>
            )}
            {pinCue.pin_graph_hash_present ? (
              <span className="ux4g-tag-tonal-info">pin_graph_hash present</span>
            ) : (
              <span className="ux4g-tag-tonal-warning">pin_graph_hash missing</span>
            )}
            <span className="ux4g-tag-outline-neutral">tsb_immutability_sealed=false</span>
          </div>
          <dl className="sf-dl">
            {orderedCasePins(app.pins).map((pin) => (
              <div key={pin.key}>
                <dt>{pin.label}</dt>
                <dd>
                  <code>{pin.version_id}</code>
                </dd>
              </div>
            ))}
            {app.pin_graph_hash ? (
              <>
                <dt>Pin graph hash</dt>
                <dd>
                  <code>{app.pin_graph_hash}</code>
                </dd>
              </>
            ) : null}
          </dl>
        </Card>
      ) : null}

      {openNotice || responseNotice || deficiencies.length > 0 ? (
        <Card
          title="Deficiency notices"
          subtitle="Raise → citizen responds → close → resume scrutiny"
        >
          {decideBlock.blocked ? (
            <Alert variant="error" title="Loop open — decide blocked">
              Approve and reject stay disabled while a deficiency is open. The citizen must respond
              before you can close.
            </Alert>
          ) : null}
          {responseNotice && app.platform_state === 'CITIZEN_RESPONSE' ? (
            <Alert variant="warning" title="Citizen response received">
              Close the open deficiency, then continue scrutiny or decide. The SLA pause resumes
              when the clock is unbound or the SLA service resumes.
            </Alert>
          ) : null}
          <ul className="sf-section">
            {deficiencies.map((d) => {
              const phase = deficiencyLoopPhase(d);
              const steps = deficiencyTimeline(d);
              return (
                <li key={d.deficiency_id} className="sf-section">
                  <div className="sf-meta-row">
                    <span className={statusTag(d.status)}>{humanStatusLabel(d.status)}</span>
                    <span className="ux4g-tag-tonal-primary">
                      {deficiencyLoopPhaseLabel(phase)}
                    </span>
                    <span className="ux4g-tag-tonal-neutral">
                      {reasonLabel(catalogue, d.reason_code)}
                    </span>
                  </div>
                  <p className="ux4g-body-s-default">
                    Requested: {d.items.map((i) => itemLabel(catalogue, i.item_code)).join(', ')}
                  </p>
                  {officerNoteFromInstructionRef(d.instruction_ref) ? (
                    <p className="ux4g-body-s-default">
                      Note sent to citizen: {officerNoteFromInstructionRef(d.instruction_ref)}
                    </p>
                  ) : null}
                  <dl className="sf-dl">
                    {steps.map((step) =>
                      step.at || step.key === 'opened' ? (
                        <div key={step.key}>
                          <dt>{step.label}</dt>
                          <dd>{step.at ?? (step.done ? '—' : 'pending')}</dd>
                        </div>
                      ) : null,
                    )}
                    {d.response_due_at ? (
                      <>
                        <dt>Response due</dt>
                        <dd>{d.response_due_at}</dd>
                      </>
                    ) : null}
                  </dl>
                  {d.status === 'OPEN' ? (
                    <p className="ux4g-body-s-default">
                      Waiting for the citizen to upload and resubmit. Decide is blocked while OPEN.
                    </p>
                  ) : null}
                  {d.status === 'RESPONSE_RECEIVED' ? (
                    <div className="sf-actions">
                      <Button
                        variant="outline-primary"
                        disabled={busy}
                        onClick={() => void closeOpenDeficiency(d.deficiency_id)}
                      >
                        Close deficiency
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      <Card
        title="SLA clock"
        subtitle={`Policy pin ${app.pins?.sla_policy_version_id ?? '—'} · sample lab 10 working days`}
      >
        {hasSlaBreach(slaClocks) && breachSummary ? (
          <Alert variant="error" title="Breach visibility">
            {breachSummary}
          </Alert>
        ) : null}
        {!slaMounted ? (
          <Alert variant="info" title="SLA not mounted on this lab host">
            The SLA service is optional on this lab host. When unset, deficiency still works with an
            unbound SLA port.
          </Alert>
        ) : slaClocks.length === 0 ? (
          <p className="ux4g-body-m-default">
            No clock yet. The OVERALL clock starts after citizen SUBMIT (portal mapping{' '}
            {SAMPLE_LAB_SLA_CATALOGUE.portal_clock_start_event} →{' '}
            {SAMPLE_LAB_SLA_CATALOGUE.cmp029_start_anchor}).
          </p>
        ) : (
          <ul className="sf-section">
            {slaClocks.map((clock) => (
              <li key={clock.clock_id} className="sf-section">
                <div className="sf-meta-row">
                  <span className={slaStatusTag(clock.clock_status)}>
                    {clockStatusLabel(clock.clock_status)}
                  </span>
                  <span className="ux4g-tag-tonal-neutral">{clock.stage_code}</span>
                  {clock.pause_reason_code ? (
                    <span className="ux4g-tag-tonal-warning">
                      {pauseReasonLabel(clock.pause_reason_code)}
                    </span>
                  ) : null}
                  {clock.breach_at || clock.clock_status === 'BREACHED' ? (
                    <span className="ux4g-tag-tonal-error">Breach recorded</span>
                  ) : null}
                  {clock.warning_emitted_at ? (
                    <span className="ux4g-tag-tonal-warning">Warning emitted</span>
                  ) : null}
                  {clock.escalation_level > 0 ? (
                    <span className="ux4g-tag-tonal-error">
                      Escalation L{clock.escalation_level}
                    </span>
                  ) : null}
                </div>
                <dl className="sf-dl">
                  <dt>Deadline</dt>
                  <dd>{clock.deadline_at || '—'}</dd>
                  <dt>Start anchor</dt>
                  <dd>
                    {clock.portal_clock_start_event} ({clock.start_anchor})
                  </dd>
                  <dt>Completion anchor</dt>
                  <dd>{clock.completion_anchor}</dd>
                  {clock.warning_emitted_at ? (
                    <>
                      <dt>Warning at</dt>
                      <dd>{clock.warning_emitted_at}</dd>
                    </>
                  ) : null}
                  {clock.breach_at ? (
                    <>
                      <dt>Breach at</dt>
                      <dd>{clock.breach_at}</dd>
                    </>
                  ) : null}
                  {clock.paused_at ? (
                    <>
                      <dt>Paused at</dt>
                      <dd>{clock.paused_at}</dd>
                    </>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title="Case audit trail"
        subtitle={`${auditDepth.total} events · deficiency loops ${auditDepth.deficiency_loops} · actor ids withheld · sample lab`}
      >
        {transitions.length === 0 ? (
          <p className="ux4g-body-m-default">No transitions loaded for this case yet.</p>
        ) : (
          <ol className="sf-section">
            {transitions.map((t) => (
              <li key={t.transition_id} className="sf-section">
                <div className="sf-meta-row">
                  <span className="ux4g-tag-tonal-neutral">v{t.aggregate_version}</span>
                  <span className="ux4g-tag-tonal-primary">
                    {transitionCommandLabel(t.command)}
                  </span>
                  <span className="ux4g-tag-tonal-info">{transitionSummary(t)}</span>
                  <span className="ux4g-tag-outline-neutral">{t.actor_type}</span>
                  {t.transition_class ? (
                    <span className="ux4g-tag-outline-neutral">{t.transition_class}</span>
                  ) : null}
                </div>
                <dl className="sf-dl">
                  <dt>Occurred</dt>
                  <dd>{t.occurred_at}</dd>
                  <dt>Correlation</dt>
                  <dd title={t.correlation_id}>
                    <code>{shortCorrelationId(t.correlation_id)}</code>
                  </dd>
                  <dt>Authz policy revision</dt>
                  <dd>
                    <code>{t.authz_policy_revision}</code>
                  </dd>
                  {t.reason_code ? (
                    <>
                      <dt>Reason</dt>
                      <dd>{t.reason_code}</dd>
                    </>
                  ) : null}
                </dl>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
