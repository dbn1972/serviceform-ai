import { Alert, Button, Card, Checkbox, Select } from '@serviceform/ui-ux4g';
import { rejectReasonOptions } from '../../lib/portal/reject-view';

/**
 * Reject confirmation (UAT A7): a reason from the published SAMPLE_LAB catalogue and an explicit
 * confirmation are both required before the REJECT button is enabled. The reason is stored on
 * the case transition and shown to the applicant.
 */
export function RejectConfirm({
  reasonCode,
  confirmed,
  busy,
  onReasonChange,
  onConfirmChange,
  onSubmit,
  onCancel,
}: {
  reasonCode: string;
  confirmed: boolean;
  busy: boolean;
  onReasonChange: (code: string) => void;
  onConfirmChange: (confirmed: boolean) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const ready = reasonCode !== '' && confirmed;
  return (
    <Card
      title="Reject this application"
      subtitle="Sample lab reason list — not statute"
      footer={
        <div className="sf-actions">
          <Button variant="danger" disabled={busy || !ready} onClick={onSubmit}>
            Confirm rejection
          </Button>
          <Button variant="outline-neutral" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      }
    >
      <Alert variant="warning" title="This is a recorded human decision">
        The applicant is told the reason you choose. The case moves to Rejected and cannot be undone
        from this screen.
      </Alert>
      <Select
        label="Reason for rejection"
        placeholder="Select a reason"
        value={reasonCode}
        onChange={(e) => onReasonChange(e.target.value)}
        options={rejectReasonOptions()}
      />
      <Checkbox
        label="I confirm I am rejecting this application for the reason selected"
        checked={confirmed}
        onChange={(e) => onConfirmChange(e.target.checked)}
      />
    </Card>
  );
}
