import { Alert, Card } from '@serviceform/ui-ux4g';
import {
  RULE_ADVISORY_LABEL,
  ruleOutcomeView,
  type RuleOutcomePayload,
} from '../../lib/portal/rule-view';

/** Indicative rule outcome with reason codes — labelled advisory (UAT A6, Constitution #20). */
export function RuleOutcomeCard({ outcome }: { outcome: RuleOutcomePayload | null }) {
  const view = ruleOutcomeView(outcome);
  return (
    <Card title={view.heading} subtitle={RULE_ADVISORY_LABEL}>
      <div className="sf-meta-row">
        <span className="ux4g-tag-outline-warning">Advisory</span>
        {view.outcome_label ? (
          <span className="ux4g-tag-tonal-info">{view.outcome_label}</span>
        ) : (
          <span className="ux4g-tag-tonal-neutral">Not available</span>
        )}
      </div>
      <p className="ux4g-body-m-default">{view.note}</p>
      {view.reasons.length > 0 ? (
        <dl className="sf-dl" aria-label="Rule reason codes">
          {view.reasons.map((reason) => (
            <div key={reason.code}>
              <dt>{reason.label}</dt>
              <dd>
                <code>{reason.code}</code>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {view.available && view.reasons.length === 0 ? (
        <p className="ux4g-body-s-default">The rule pack returned no reason codes.</p>
      ) : null}
      <Alert variant="warning" title="Not a decision">
        Approve or reject remains a human decision recorded by you. This outcome is input only.
      </Alert>
    </Card>
  );
}
