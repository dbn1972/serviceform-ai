import { Card } from '@serviceform/ui-ux4g';
import { submittedAnswerRows } from '../../lib/portal/answers-view';

/** Every answer the citizen submitted, including date of birth (UAT A6). */
export function SubmittedAnswers({ answers }: { answers: Record<string, unknown> | undefined }) {
  const rows = submittedAnswerRows(answers);
  return (
    <Card
      title="Submitted answers"
      subtitle="Everything the applicant entered, exactly as submitted"
    >
      <dl className="sf-dl" aria-label="Submitted answers">
        {rows.map((row) => (
          <div key={row.key}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
