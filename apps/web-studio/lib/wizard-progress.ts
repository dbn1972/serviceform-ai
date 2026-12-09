import type { TemplateLibraryCloneStepId } from '@serviceform/service-templates';

const KEY = 'sf.studio.template-library.wizard';

export type WizardProgress = {
  template_id: string;
  done: Partial<Record<TemplateLibraryCloneStepId, boolean>>;
  updated_at: string;
};

function readAll(): Record<string, WizardProgress> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WizardProgress>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, WizardProgress>): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(KEY, JSON.stringify(all));
}

export function readWizardProgress(templateId: string): WizardProgress | null {
  return readAll()[templateId] ?? null;
}

export function markWizardStep(
  templateId: string,
  step: TemplateLibraryCloneStepId,
  done = true,
): WizardProgress {
  const all = readAll();
  const prev = all[templateId] ?? {
    template_id: templateId,
    done: {},
    updated_at: new Date().toISOString(),
  };
  const next: WizardProgress = {
    template_id: templateId,
    done: { ...prev.done, [step]: done },
    updated_at: new Date().toISOString(),
  };
  all[templateId] = next;
  writeAll(all);
  return next;
}
