import { Alert, Card } from '@serviceform/ui-ux4g';
import {
  evidenceSourceLabel,
  inlineViewKind,
  type EvidenceItem,
} from '../../lib/portal/evidence-view';

export type EvidenceListItem = EvidenceItem & { view_path: string };

/**
 * Inline PDF / image viewer for submitted evidence and deficiency re-uploads (UAT A6). Technical
 * acceptance only (CMP-013 clean scan) — never a statement that the document is genuine.
 */
export function EvidenceViewer({
  items,
  loaded,
}: {
  items: readonly EvidenceListItem[];
  loaded: boolean;
}) {
  return (
    <Card
      title="Evidence"
      subtitle="Documents the applicant uploaded, including replies to deficiency notices"
    >
      <Alert variant="info" title="Technical check only">
        A clean file scan means the upload is readable and safe to open. It does not verify that the
        document is genuine; that judgement is yours.
      </Alert>
      {!loaded ? (
        <p className="ux4g-body-m-default" role="status">
          Loading evidence…
        </p>
      ) : items.length === 0 ? (
        <p className="ux4g-body-m-default">No uploaded evidence is linked to this case.</p>
      ) : (
        <ul className="sf-section">
          {items.map((item, index) => {
            const kind = inlineViewKind(item.content_type);
            const title = `${item.label} ${index + 1}`;
            return (
              <li key={item.document_id} className="sf-section">
                <div className="sf-meta-row">
                  <span className="ux4g-tag-tonal-primary">{evidenceSourceLabel(item.source)}</span>
                  <span className="ux4g-tag-tonal-neutral">
                    {item.content_type ?? 'unknown type'}
                  </span>
                  {item.technically_accepted ? (
                    <span className="ux4g-tag-tonal-success">Scan clean</span>
                  ) : (
                    <span className="ux4g-tag-tonal-warning">Not available to view</span>
                  )}
                </div>
                {item.technically_accepted && kind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="sf-evidence-frame" src={item.view_path} alt={title} />
                ) : null}
                {item.technically_accepted && kind === 'pdf' ? (
                  // Not in the tab order — "Open in a new tab" is the keyboard path (a11y).
                  <iframe
                    className="sf-evidence-frame"
                    src={item.view_path}
                    title={title}
                    tabIndex={-1}
                  />
                ) : null}
                {item.technically_accepted && kind ? (
                  <p className="ux4g-body-s-default">
                    <a href={item.view_path} target="_blank" rel="noopener noreferrer">
                      Open {title} in a new tab
                    </a>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
