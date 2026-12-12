import { Alert, Button, Card, Select } from '@serviceform/ui-ux4g';
import { overrideReasonOptions } from '../../lib/portal/four-eyes-view';

/**
 * C1 logged override confirmation: same officer who forwarded ENTER_DECISION_PENDING
 * must pick a catalogue `override_reason_code` before APPROVE/REJECT in OVERRIDE mode.
 * SAMPLE_LAB catalogue only — not statute. CERTIFIED=false.
 */
export function OverrideConfirm({
  reasonCode,
  busy,
  decisionLabel,
  onReasonChange,
  onSubmit,
  onCancel,
}: {
  reasonCode: string;
  busy: boolean;
  decisionLabel: 'Approve' | 'Reject';
  onReasonChange: (code: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const ready = reasonCode !== '';
  return (
    <Card
      title="Four-eyes override required"
      subtitle="Logged override · SAMPLE_LAB catalogue — not statute"
      footer={
        <div className="sf-actions">
          <Button disabled={busy || !ready} onClick={onSubmit}>
            {decisionLabel} with override
          </Button>
          <Button variant="outline-neutral" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      }
    >
      <Alert variant="warning" title="Same officer performed scrutiny forward">
        Platform four-eyes is in OVERRIDE mode. Choose a published override reason. The decision is
        audited as action_class OVERRIDE with this code. Do not use this path in production without
        a logged operational basis.
      </Alert>
      <Select
        id="override-reason"
        name="override_reason_code"
        label="Override reason"
        placeholder="Select an override reason"
        value={reasonCode}
        onChange={(e) => onReasonChange(e.target.value)}
        options={overrideReasonOptions()}
        hint="Stored on the CMP-031 / outbox audit event as the OVERRIDE reason."
      />
    </Card>
  );
}
