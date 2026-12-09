'use client';

import { Icon, TextInput } from '@serviceform/ui-ux4g';
import type { TemplateLibrarySummary } from '@serviceform/service-templates';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { LIBRARY_ROLE_TAG, OFFER_ROLE_TAG } from '../lib/template-library';
import { STATUS_TAG } from '../lib/templates';

const ALL = 'ALL';

function Select({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="ux4g-input-container ux4g-input-m ux4g-input-default">
      <label className="ux4g-label-m-default" htmlFor={id}>
        {label}
      </label>
      <div className="ux4g-input">
        <select
          id={id}
          className="ux4g-input-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** Browse the Studio template library (214 packs). Library ≠ citizen offer. */
export function TemplateCatalogue({ templates }: { templates: readonly TemplateLibrarySummary[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  const [libraryRole, setLibraryRole] = useState(ALL);
  const [offerRole, setOfferRole] = useState(ALL);
  const categories = useMemo(
    () => [...new Set(templates.map((t) => t.category))].sort(),
    [templates],
  );
  const shown = templates.filter((t) => {
    const q = query.trim().toLowerCase();
    const text = `${t.name} ${t.catalogue_id} ${t.summary}`.toLowerCase();
    return (
      (!q || text.includes(q)) &&
      (category === ALL || t.category === category) &&
      (libraryRole === ALL || t.library_role === libraryRole) &&
      (offerRole === ALL || t.offer_role === offerRole)
    );
  });

  return (
    <div className="sf-section">
      <div role="search" className="sf-catalogue-toolbar" aria-label="Filter templates">
        <TextInput
          id="template-search"
          label="Search templates"
          type="search"
          value={query}
          hint="Name, catalogue id or summary"
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          id="template-category"
          label="Category"
          value={category}
          options={[
            { value: ALL, label: 'All categories' },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
          onChange={setCategory}
        />
        <Select
          id="template-library-role"
          label="Library role"
          value={libraryRole}
          options={[
            { value: ALL, label: 'All library roles' },
            { value: 'TEMPLATE_LIBRARY', label: 'Template library (DRAFT)' },
            { value: 'GOLDEN_PUBLISHED', label: 'Published golden' },
          ]}
          onChange={setLibraryRole}
        />
        <Select
          id="template-offer-role"
          label="Citizen offer"
          value={offerRole}
          options={[
            { value: ALL, label: 'All offer states' },
            { value: 'CITIZEN_OFFERED_PUBLISHED', label: 'Citizen offered (PUBLISHED)' },
            { value: 'LAB_OFFERED_DUMMY', label: 'Lab offer (DUMMY)' },
            { value: 'NOT_OFFERED', label: 'Not offered' },
          ]}
          onChange={setOfferRole}
        />
      </div>

      <p className="sf-result-count" role="status" aria-live="polite">
        {shown.length} of {templates.length} templates
      </p>

      {shown.length === 0 ? (
        <p className="ux4g-body-m-default">No template matches these filters.</p>
      ) : (
        <ul className="sf-catalogue-grid" aria-label="Certificate templates">
          {shown.map((t) => (
            <li key={t.template_id}>
              <article className="sf-template-card" aria-labelledby={`tpl-${t.template_id}`}>
                <div className="sf-template-card-head">
                  <span className="sf-service-mark">
                    <Icon name={t.library_role === 'GOLDEN_PUBLISHED' ? 'document' : 'layers'} />
                  </span>
                  <div>
                    <p className="sf-service-code">{t.catalogue_id}</p>
                    <h2 id={`tpl-${t.template_id}`} className="ux4g-heading-s-strong">
                      {t.name}
                    </h2>
                  </div>
                </div>
                <p className="ux4g-body-s-default">{t.summary}</p>
                <div className="sf-tag-row">
                  <span className={LIBRARY_ROLE_TAG[t.library_role]}>{t.library_label}</span>
                  <span className={OFFER_ROLE_TAG[t.offer_role]}>{t.offer_label}</span>
                  <span className="ux4g-tag-tonal-neutral">{t.output_type}</span>
                  <span className={STATUS_TAG[t.latest_status]}>
                    Latest · {t.latest_status}
                    {t.published_version ? ` · pub v${t.published_version}` : ''}
                  </span>
                </div>
                <div className="sf-template-card-foot">
                  <span className="ux4g-body-s-default">{t.category}</span>
                  <div className="sf-actions">
                    <Link
                      className="ux4g-btn-outline-neutral ux4g-btn-s"
                      href={`/templates/${t.template_id}`}
                      aria-label={`Open ${t.name} template`}
                    >
                      Open template
                    </Link>
                    <Link
                      className="ux4g-btn-primary ux4g-btn-s"
                      href={`/templates/use/${t.template_id}`}
                      aria-label={`Use template ${t.name}`}
                    >
                      Use template
                      <Icon name="arrow-right" size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
