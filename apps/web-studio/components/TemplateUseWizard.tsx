'use client';

import { Alert, Button, Card, Icon, TextInput } from '@serviceform/ui-ux4g';
import type { TemplateLibraryClonePlan } from '@serviceform/service-templates';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { markWizardStep, readWizardProgress } from '../lib/wizard-progress';

/**
 * Studio "Use template" clone wizard.
 * Order: forms → workflow → rules → overlays → maker-checker publish.
 * Never auto-publishes. SAMPLE_LAB_DUMMY stays labeled.
 */
export function TemplateUseWizard({ plan }: { plan: TemplateLibraryClonePlan }) {
  const [done, setDone] = useState<Partial<Record<(typeof plan.steps)[number]['id'], boolean>>>({});
  const [pilotTo, setPilotTo] = useState('LGD-S-02');
  const [pilotMsg, setPilotMsg] = useState('');
  const [pilotBusy, setPilotBusy] = useState(false);

  useEffect(() => {
    const saved = readWizardProgress(plan.template_id);
    if (saved) setDone(saved.done);
  }, [plan.template_id]);

  const current = useMemo(() => {
    return plan.steps.find((s) => !done[s.id]) ?? plan.steps[plan.steps.length - 1];
  }, [done, plan.steps]);

  function mark(id: (typeof plan.steps)[number]['id']) {
    const next = markWizardStep(plan.template_id, id, true);
    setDone(next.done);
  }

  async function clonePilotOverlay() {
    setPilotBusy(true);
    setPilotMsg('');
    try {
      const res = await fetch('/api/lab/pilot-state-overlays/clone', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          from_lgd_state_code: 'LGD-S-01',
          to_lgd_state_code: pilotTo.trim().toUpperCase(),
          overwrite: false,
        }),
      });
      const body = (await res.json()) as { message?: string; honesty_stamp?: string };
      if (!res.ok) {
        setPilotMsg(body.message ?? 'Clone refused');
      } else {
        setPilotMsg(body.honesty_stamp ?? 'Pilot overlay cloned (SAMPLE_LAB_DUMMY)');
        mark('overlays');
      }
    } catch {
      setPilotMsg('Clone request failed');
    } finally {
      setPilotBusy(false);
    }
  }

  return (
    <div className="sf-section" data-testid="template-use-wizard">
      <Alert variant="warning" title="Template library · not auto-publish">
        {plan.honesty.stamp}. Citizen offer only after a different officer approves the TSB pin.
        DUMMY ≠ statute. DigiLocker stays SIMULATED.
      </Alert>

      <div className="sf-tag-row">
        <span className="ux4g-tag-tonal-neutral">{plan.catalogue_id}</span>
        <span className="ux4g-tag-tonal-neutral">{plan.output_type}</span>
        <span className="ux4g-tag-outline-warning">{plan.honesty.library_label}</span>
        <span className="ux4g-tag-outline-warning">{plan.honesty.offer_label}</span>
        <span className="ux4g-tag-tonal-neutral">
          Source v{plan.source_version} · {plan.source_status}
        </span>
      </div>

      <ol className="sf-designer-publish-steps" aria-label="Use template steps">
        {plan.steps.map((step, index) => {
          const state = done[step.id] ? 'done' : step.id === current?.id ? 'current' : 'todo';
          return (
            <li
              key={step.id}
              className={`sf-designer-publish-step sf-designer-publish-${state}`}
              data-testid={`wizard-step-${step.id}`}
            >
              <span className="sf-designer-publish-index" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={16} /> : index + 1}
              </span>
              <div className="sf-designer-publish-body">
                <h2 className="ux4g-label-l-strong">
                  {step.title}
                  {step.required ? null : <span className="ux4g-body-s-default"> (optional)</span>}
                </h2>
                <p className="ux4g-body-m-default">{step.description}</p>
                <div className="sf-actions">
                  <Link
                    className="ux4g-btn-primary ux4g-btn-s"
                    href={step.href}
                    aria-label={`Open ${step.title} for ${plan.name}`}
                  >
                    Open {step.title}
                    <Icon name="arrow-right" size={16} />
                  </Link>
                  <Button
                    size="s"
                    variant="outline-neutral"
                    onClick={() => mark(step.id)}
                    aria-label={`Mark ${step.title} done`}
                  >
                    Mark done
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <Card
        title="Policy overlays (LGD-S-01 pilot pattern)"
        subtitle="Clone SAMPLE_LAB_DUMMY fee / eligibility / evidence / SLA — codes only"
      >
        <p className="ux4g-body-m-default">
          Pull the pilot overlay and remap LGD codes. No jurisdiction names in domain logic. Still
          SAMPLE_LAB_DUMMY until the owner supplies statute.
        </p>
        <div className="sf-designer-row sf-designer-row-end">
          <TextInput
            id="pilot-to-lgd"
            label="New LGD state code"
            value={pilotTo}
            hint="Example: LGD-S-02"
            onChange={(e) => setPilotTo(e.target.value)}
          />
          <Button
            variant="outline-primary"
            disabled={pilotBusy || !pilotTo.trim()}
            onClick={() => void clonePilotOverlay()}
          >
            {pilotBusy ? 'Cloning…' : 'Clone pilot overlay'}
          </Button>
        </div>
        {pilotMsg ? (
          <p className="ux4g-body-s-default" role="status" data-testid="pilot-clone-status">
            {pilotMsg}
          </p>
        ) : null}
        <p className="ux4g-body-s-default">
          Fee / SLA designers and Admin Bindings can also clone or edit SAMPLE_LAB_DUMMY pilot
          overlays (codes only).
        </p>
        <div className="sf-actions">
          <Link
            className="ux4g-btn-outline-neutral ux4g-btn-s"
            href={plan.steps.find((s) => s.id === 'overlays')?.href ?? '/fees'}
          >
            Open overlays step
          </Link>
        </div>
      </Card>

      <Alert variant="info" title="Publish path">
        This wizard never publishes. Use the Publication desk after forms, workflow and rules drafts
        are frozen. Maker cannot self-approve. Outside SAMPLE_LAB, SAMPLE_LAB_DUMMY is refused
        (fail-closed).
      </Alert>
    </div>
  );
}
