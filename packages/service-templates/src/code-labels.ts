/**
 * Display labels for SAMPLE_LAB codes (UAT A16). Real tenants take labels from CMP-010 / LGD
 * master data; until a code set is bound this keeps raw codes out of citizen dropdowns without
 * naming real places in domain logic.
 */
export const SAMPLE_LAB_CODE_LABELS: Record<string, string> = {
  OD: 'Sample state',
  XX: 'Other (sample)',
};

const SAMPLE_LAB_CODE_PREFIX_LABELS: readonly { prefix: string; noun: string }[] = [
  { prefix: 'LGD-S-', noun: 'Sample state' },
  { prefix: 'LGD-D-', noun: 'Sample district' },
  { prefix: 'LGD-U-', noun: 'Sample local body' },
];

export function labelForCode(code: string): string {
  const known = SAMPLE_LAB_CODE_LABELS[code];
  if (known) return known;
  const upper = code.toUpperCase();
  for (const { prefix, noun } of SAMPLE_LAB_CODE_PREFIX_LABELS) {
    if (upper.startsWith(prefix)) return `${noun} ${upper.slice(prefix.length)}`;
  }
  return code;
}
