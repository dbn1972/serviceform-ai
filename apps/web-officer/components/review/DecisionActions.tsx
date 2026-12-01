import { Button } from '@serviceform/ui-ux4g';
import type { DeskAction } from '../../lib/portal/desk';

/**
 * Desk decision buttons (UAT A13). Buttons come only from `actions`, which the caller derives
 * from the open HUMAN_TASK role (or the session when no task exists) — never a default pair.
 */
export function DecisionActions({
  actions,
  canRaise,
  busy,
  onForward,
  onApprove,
  onReject,
  onRaise,
}: {
  actions: readonly DeskAction[];
  canRaise: boolean;
  busy: boolean;
  onForward: () => void;
  onApprove: () => void;
  onReject: () => void;
  onRaise: () => void;
}) {
  if (actions.length === 0 && !canRaise) {
    return (
      <p className="ux4g-body-s-default" role="status">
        No desk action is available to you for this case. Decisions appear only when an open task is
        assigned to your desk.
      </p>
    );
  }
  return (
    <div className="sf-actions">
      {actions.includes('FORWARD') ? (
        <Button disabled={busy} onClick={onForward}>
          Forward for approval
        </Button>
      ) : null}
      {actions.includes('APPROVE') ? (
        <Button disabled={busy} onClick={onApprove}>
          Approve
        </Button>
      ) : null}
      {actions.includes('REJECT') ? (
        <Button variant="outline-danger" disabled={busy} onClick={onReject}>
          Reject
        </Button>
      ) : null}
      {canRaise ? (
        <Button variant="outline-primary" disabled={busy} onClick={onRaise}>
          Raise deficiency
        </Button>
      ) : null}
    </div>
  );
}
