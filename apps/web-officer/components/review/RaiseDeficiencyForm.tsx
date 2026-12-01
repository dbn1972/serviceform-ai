import { Button, Card, Checkbox, Select, TextInput } from '@serviceform/ui-ux4g';
import {
  OFFICER_NOTE_MAX_BYTES,
  noticeLabel,
} from '@serviceform/m10-sample-lab/deficiency-catalogue';
import { defaultItemTicks, type RaiseCatalogueView } from '../../lib/portal/deficiency-view';

export interface RaiseCatalogue extends RaiseCatalogueView {
  reasons: {
    reason_code: string;
    label: string;
    notice_code: string;
    instruction_ref: string;
    default_item_codes: string[];
  }[];
  item_codes: { item_code: string; label: string }[];
}

/**
 * Raise deficiency form (UAT A14). Pre-ticked defaults are real checkboxes the officer can
 * untick; what is ticked on screen is exactly what is sent. The optional note goes to the citizen.
 */
export function RaiseDeficiencyForm({
  catalogue,
  reasonCode,
  itemCodes,
  note,
  busy,
  onReasonChange,
  onToggleItem,
  onNoteChange,
  onSubmit,
  onCancel,
}: {
  catalogue: RaiseCatalogue;
  reasonCode: string;
  itemCodes: readonly string[];
  note: string;
  busy: boolean;
  onReasonChange: (code: string) => void;
  onToggleItem: (code: string) => void;
  onNoteChange: (note: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const defaults = new Set(defaultItemTicks(catalogue, reasonCode));
  const selectedReason = catalogue.reasons.find((r) => r.reason_code === reasonCode);
  return (
    <Card
      title="Raise deficiency"
      subtitle="Ask the citizen for more evidence"
      footer={
        <div className="sf-actions">
          <Button disabled={busy} onClick={onSubmit}>
            Send request to citizen
          </Button>
          <Button variant="outline-neutral" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      }
    >
      <Select
        label="Reason"
        value={reasonCode}
        onChange={(e) => onReasonChange(e.target.value)}
        options={catalogue.reasons.map((r) => ({ value: r.reason_code, label: r.label }))}
      />
      <fieldset className="sf-section">
        <legend className="ux4g-label-m-strong">Documents to request</legend>
        <p className="ux4g-body-s-default">
          Documents marked &ldquo;suggested&rdquo; are pre-selected for this reason. Untick any you
          do not need; only the documents ticked here are requested.
        </p>
        <div className="sf-section">
          {catalogue.item_codes.map((item) => (
            <Checkbox
              key={item.item_code}
              label={item.label}
              description={defaults.has(item.item_code) ? 'Suggested for this reason' : undefined}
              checked={itemCodes.includes(item.item_code)}
              onChange={() => onToggleItem(item.item_code)}
            />
          ))}
        </div>
      </fieldset>
      <TextInput
        label="Note to the citizen"
        optional
        value={note}
        maxLength={OFFICER_NOTE_MAX_BYTES}
        onChange={(e) => onNoteChange(e.target.value)}
        hint={`Plain text, up to ${OFFICER_NOTE_MAX_BYTES} characters. The citizen sees this with the request. Do not include Aadhaar numbers or other sensitive data.`}
      />
      {selectedReason ? (
        <>
          <p className="ux4g-body-s-default">{noticeLabel(selectedReason.notice_code)}</p>
          <details>
            <summary className="ux4g-text-link-m">Technical details</summary>
            <p className="ux4g-body-s-default">
              Published instruction reference: <code>{selectedReason.instruction_ref}</code>
            </p>
          </details>
        </>
      ) : null}
    </Card>
  );
}
