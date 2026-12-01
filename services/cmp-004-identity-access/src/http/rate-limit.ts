import type { FastifyRequest } from 'fastify';
import { Cmp004Error } from '../errors.js';
import { LAB_OTP_LIMITS, resolveOtpLimits } from '../otp-limits.js';

/**
 * Dual-package registration (@fastify/rate-limit + fastify-rate-limit) matches CMP-032 / CodeQL.
 * Keys on Fastify `request.ip`. With host `trustProxy` limited to the BFF hop (ADR-0008 / SEC F-08),
 * that is the real client address; otherwise it is the TCP peer (typically the BFF). Per-channel
 * OTP failure budget (F-06) remains separate from this IP key.
 */
export function identityRateLimitOptions(max: number, timeWindow: number) {
  return {
    global: true,
    max,
    timeWindow,
    ipv6Subnet: 64,
    hook: 'onRequest' as const,
    keyGenerator: (request: FastifyRequest) => request.ip,
    errorResponseBuilder: () => new Cmp004Error('SF-RATE-001', { statusCode: 429 }),
  };
}

/** Lab defaults kept for unit tests that do not resolve a profile. */
export const DEFAULT_IDENTITY_RATE_LIMIT_MAX = LAB_OTP_LIMITS.ipRateLimitMax;
export const DEFAULT_IDENTITY_RATE_LIMIT_WINDOW_MS = LAB_OTP_LIMITS.ipRateLimitWindowMs;

/** Resolve IP rate-limit pair from C5 lab/production profile (+ env overrides). */
export function resolvedIdentityRateLimit(env: Record<string, string | undefined> = process.env): {
  max: number;
  windowMs: number;
} {
  const limits = resolveOtpLimits(env);
  return { max: limits.ipRateLimitMax, windowMs: limits.ipRateLimitWindowMs };
}
