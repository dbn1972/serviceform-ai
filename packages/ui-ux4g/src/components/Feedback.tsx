import type { ReactNode } from 'react';
import type { PlainFailure } from '../plain-failure';

export type RadioOption = { value: string; label: ReactNode };

export type RadioGroupProps = {
  name: string;
  legend: string;
  options: readonly RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  error?: boolean;
  /** Helper or error text announced with the group. */
  message?: ReactNode;
  disabled?: boolean;
};

export function RadioGroup({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  message,
  disabled,
}: RadioGroupProps) {
  const messageId = message ? `${name}-message` : undefined;
  return (
    <fieldset
      className={error ? 'ux4g-radio ux4g-radio-error' : 'ux4g-radio'}
      aria-describedby={messageId}
      disabled={disabled}
    >
      <legend className="ux4g-label-m-strong">{legend}</legend>
      {options.map((opt) => {
        const id = `${name}-${opt.value}`;
        return (
          <label key={opt.value} className="ux4g-radio" htmlFor={id}>
            <input
              id={id}
              type="radio"
              className="ux4g-radio-input"
              name={name}
              value={opt.value}
              checked={value === undefined ? undefined : value === opt.value}
              onChange={onChange ? () => onChange(opt.value) : undefined}
            />
            <span className="ux4g-radio-control" aria-hidden="true">
              <span className="ux4g-radiomark" />
            </span>
            <span className="ux4g-label-m-default">{opt.label}</span>
          </label>
        );
      })}
      {message ? (
        <p id={messageId} className="ux4g-input-helper ux4g-input-helper-text">
          {message}
        </p>
      ) : null}
    </fieldset>
  );
}

export type SwitchProps = {
  id?: string;
  name?: string;
  label: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
};

export function Switch({ id, name, label, checked, onChange, disabled }: SwitchProps) {
  const fieldId = id ?? name ?? 'sf-switch';
  return (
    <label className="ux4g-switch" htmlFor={fieldId}>
      <input
        id={fieldId}
        name={name}
        type="checkbox"
        role="switch"
        className="ux4g-switch-input"
        checked={checked}
        disabled={disabled}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
      />
      <span className="ux4g-switch-control" aria-hidden="true">
        <span className="ux4g-switch-track">
          <span className="ux4g-switch-thumb" />
        </span>
      </span>
      <span className="ux4g-label-m-default">{label}</span>
    </label>
  );
}

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export type AlertProps = {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
};

export function Alert({ variant = 'info', title, children }: AlertProps) {
  return (
    <div
      className={`ux4g-alert ux4g-alert-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      {title ? <p className="ux4g-alert-title">{title}</p> : null}
      <div className="ux4g-alert-message">{children}</div>
    </div>
  );
}

export type CardProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  footer?: ReactNode;
};

export function Card({ title, subtitle, children, footer }: CardProps) {
  return (
    <section className="ux4g-card ux4g-card-outline ux4g-card-solid ux4g-card-vertical sf-card">
      {title || subtitle ? (
        <div className="ux4g-card-header">
          {title ? <h2 className="ux4g-card-title">{title}</h2> : null}
          {subtitle ? <p className="ux4g-card-sub-title">{subtitle}</p> : null}
        </div>
      ) : null}
      <div className="ux4g-card-body sf-card-body">{children}</div>
      {footer ? <div className="ux4g-card-footer">{footer}</div> : null}
    </section>
  );
}

export type TextLinkProps = {
  href: string;
  children: ReactNode;
};

export function TextLink({ href, children }: TextLinkProps) {
  return (
    <a className="ux4g-text-link-m" href={href}>
      {children}
    </a>
  );
}

export type ErrorAlertProps = {
  failure: PlainFailure;
};

/** UX4G error alert in plain words; raw platform codes sit only under "Technical details". */
export function ErrorAlert({ failure }: ErrorAlertProps) {
  return (
    <Alert variant="error" title={failure.title}>
      <p className="ux4g-body-m-default">{failure.reason}</p>
      <p className="ux4g-body-m-default">{failure.next}</p>
      {failure.technical.length > 0 ? (
        <details>
          <summary className="ux4g-text-link-m">Technical details</summary>
          <ul className="sf-list" aria-label="Technical details">
            {failure.technical.map((line) => (
              <li key={line}>
                <code>{line}</code>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Alert>
  );
}
