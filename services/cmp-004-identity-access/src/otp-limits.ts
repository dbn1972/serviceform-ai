/**
 * C5 — OTP / identity rate limits. Lab stays looser; production uses owner-accepted caps.
 * Tunable via SF_CMP004_OTP_PROFILE=lab|production and optional per-limit env overrides.
 */

export type OtpLimitProfile = 'lab' | 'production';

export interface OtpLimits {
  profile: OtpLimitProfile;
  /** Minimum gap between challenges for the same mobile. */
  resendAfterMs: number;
  /** Challenges per mobile inside the rolling window. */
  channelChallengeHourlyCap: number;
  channelChallengeWindowMs: number;
  /** Failed verify attempts per mobile inside the budget window. */
  channelFailedAttemptBudget: number;
  channelBudgetWindowMs: number;
  /** Max attempts on a single challenge before it is locked. */
  maxAttemptsPerChallenge: number;
  /** IP bucket for CMP-004 HTTP rate limit. */
  ipRateLimitMax: number;
  ipRateLimitWindowMs: number;
}

/** SAMPLE_LAB / LOCAL / CI interim (owner C5: lab may stay looser). */
export const LAB_OTP_LIMITS: OtpLimits = {
  profile: 'lab',
  resendAfterMs: 30_000,
  channelChallengeHourlyCap: 10,
  channelChallengeWindowMs: 60 * 60 * 1000,
  channelFailedAttemptBudget: 10,
  channelBudgetWindowMs: 15 * 60 * 1000,
  maxAttemptsPerChallenge: 5,
  ipRateLimitMax: 60,
  ipRateLimitWindowMs: 60_000,
};

/**
 * Production defaults (owner C5, 2026-12-01 Asia/Calcutta):
 * resend ≥60s, 5 verify / mobile / 15 min, 10 sends / mobile / hour, 60 requests / IP / hour.
 */
export const PRODUCTION_OTP_LIMITS: OtpLimits = {
  profile: 'production',
  resendAfterMs: 60_000,
  channelChallengeHourlyCap: 10,
  channelChallengeWindowMs: 60 * 60 * 1000,
  channelFailedAttemptBudget: 5,
  channelBudgetWindowMs: 15 * 60 * 1000,
  maxAttemptsPerChallenge: 5,
  ipRateLimitMax: 60,
  ipRateLimitWindowMs: 60 * 60 * 1000,
};

function positiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

export function resolveOtpProfile(
  env: Record<string, string | undefined> = process.env,
): OtpLimitProfile {
  const explicit = (env['SF_CMP004_OTP_PROFILE'] ?? '').trim().toLowerCase();
  if (explicit === 'lab' || explicit === 'production') return explicit;
  return (env['SF_ENVIRONMENT'] ?? '').toUpperCase() === 'PRODUCTION' ? 'production' : 'lab';
}

export function resolveOtpLimits(
  env: Record<string, string | undefined> = process.env,
): OtpLimits {
  const profile = resolveOtpProfile(env);
  const base = profile === 'production' ? { ...PRODUCTION_OTP_LIMITS } : { ...LAB_OTP_LIMITS };
  return {
    profile,
    resendAfterMs: positiveInt(env['SF_CMP004_OTP_RESEND_AFTER_MS'], base.resendAfterMs),
    channelChallengeHourlyCap: positiveInt(
      env['SF_CMP004_OTP_CHANNEL_HOURLY_CAP'],
      base.channelChallengeHourlyCap,
    ),
    channelChallengeWindowMs: positiveInt(
      env['SF_CMP004_OTP_CHANNEL_WINDOW_MS'],
      base.channelChallengeWindowMs,
    ),
    channelFailedAttemptBudget: positiveInt(
      env['SF_CMP004_OTP_FAILED_ATTEMPT_BUDGET'],
      base.channelFailedAttemptBudget,
    ),
    channelBudgetWindowMs: positiveInt(
      env['SF_CMP004_OTP_FAILED_BUDGET_WINDOW_MS'],
      base.channelBudgetWindowMs,
    ),
    maxAttemptsPerChallenge: positiveInt(
      env['SF_CMP004_OTP_MAX_ATTEMPTS'],
      base.maxAttemptsPerChallenge,
    ),
    ipRateLimitMax: positiveInt(env['SF_IDENTITY_RATE_LIMIT_MAX'], base.ipRateLimitMax),
    ipRateLimitWindowMs: positiveInt(
      env['SF_IDENTITY_RATE_LIMIT_WINDOW_MS'],
      base.ipRateLimitWindowMs,
    ),
  };
}
