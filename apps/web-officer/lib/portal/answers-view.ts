/**
 * Client-safe projection of every answer the citizen submitted (UAT A6). The officer must see
 * the full submission — including date of birth — not a hand-picked subset. Known fields get a
 * plain label and a stable order; any other answer in the working data is listed after them so
 * a different service never silently loses a field. No Node imports.
 */

export interface AnswerRow {
  key: string;
  label: string;
  value: string;
}

const GENDER: Record<string, string> = {
  MALE: 'Male',
  FEMALE: 'Female',
  TRANSGENDER: 'Transgender',
  OTHER: 'Other',
  PREFER_NOT_TO_SAY: 'Prefer not to say',
};

const KNOWN: { key: string; label: string }[] = [
  { key: 'applicant_name', label: 'Full name' },
  { key: 'applicant_dob', label: 'Date of birth' },
  { key: 'applicant_gender', label: 'Gender' },
  { key: 'applicant_mobile', label: 'Mobile' },
  { key: 'applicant_aadhaar_last4', label: 'Aadhaar (last 4)' },
  { key: 'residence_address', label: 'Residence address' },
  { key: 'residence_duration_months', label: 'Residence duration' },
  { key: 'purpose_of_certificate', label: 'Purpose' },
  { key: 'evidence_type', label: 'Evidence type' },
  { key: 'evidence_file_name', label: 'Evidence file' },
  { key: 'evidence_mime', label: 'Evidence file type' },
];

const ADDRESS_ORDER = [
  'house_no_or_name',
  'locality',
  'post_office',
  'district',
  'state_code',
  'pincode',
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function humanizeKey(key: string): string {
  const words = key.replace(/[_-]+/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : key;
}

function formatAddress(value: Record<string, unknown>): string {
  const parts = ADDRESS_ORDER.map((k) => value[k]).filter(
    (v): v is string | number => (typeof v === 'string' && v !== '') || typeof v === 'number',
  );
  const state = value['state_code'];
  const pin = value['pincode'];
  if (parts.length === 0) return '—';
  const head = parts.filter((p) => p !== state && p !== pin).join(', ');
  const tail = [state, pin].filter((v) => typeof v === 'string' || typeof v === 'number').join(' ');
  return [head, tail].filter(Boolean).join(', ');
}

function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'applicant_gender' && typeof value === 'string') return GENDER[value] ?? value;
  if (key === 'residence_duration_months' && typeof value === 'number') return `${value} months`;
  if (key === 'evidence_file_name' && typeof value === 'string' && UUID_RE.test(value)) {
    return 'Uploaded document (see evidence viewer)';
  }
  if (key === 'residence_address' && typeof value === 'object' && !Array.isArray(value)) {
    return formatAddress(value as Record<string, unknown>);
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map((v) => formatValue(key, v)).join(', ') || '—';
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${humanizeKey(k)}: ${formatValue(k, v)}`)
      .join('; ');
  }
  return String(value);
}

export function submittedAnswerRows(
  answers: Record<string, unknown> | null | undefined,
): AnswerRow[] {
  const data = answers ?? {};
  const knownKeys = new Set(KNOWN.map((k) => k.key));
  const rows: AnswerRow[] = [];
  for (const { key, label } of KNOWN) {
    if (key === 'evidence_mime' && !(key in data)) continue;
    rows.push({ key, label, value: formatValue(key, data[key]) });
  }
  for (const key of Object.keys(data).sort()) {
    if (knownKeys.has(key)) continue;
    rows.push({ key, label: humanizeKey(key), value: formatValue(key, data[key]) });
  }
  return rows;
}
