import {
  buildTemplateClonePlan,
  listTemplates,
  summariseForTemplateLibrary,
  type TemplateLibraryClonePlan,
  type TemplateLibrarySummary,
} from '@serviceform/service-templates';

const LAB = { environmentLabel: 'SAMPLE_LAB' as const, placementBound: true as const };

/** Studio browse rows for the template library (214 packs). */
export function templateLibrarySummaries(): TemplateLibrarySummary[] {
  return listTemplates().map((t) => summariseForTemplateLibrary(t, LAB));
}

export function clonePlanFor(templateId: string): TemplateLibraryClonePlan | null {
  return buildTemplateClonePlan(templateId, LAB);
}

export const LIBRARY_ROLE_TAG: Record<TemplateLibrarySummary['library_role'], string> = {
  TEMPLATE_LIBRARY: 'ux4g-tag-outline-warning',
  GOLDEN_PUBLISHED: 'ux4g-tag-tonal-success',
};

export const OFFER_ROLE_TAG: Record<TemplateLibrarySummary['offer_role'], string> = {
  NOT_OFFERED: 'ux4g-tag-tonal-neutral',
  LAB_OFFERED_DUMMY: 'ux4g-tag-outline-warning',
  CITIZEN_OFFERED_PUBLISHED: 'ux4g-tag-tonal-success',
};
