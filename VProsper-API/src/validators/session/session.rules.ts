import {
  fieldArrayChain,
  optionalNonEmptyStringChain,
  requireNonEmptyStringChain,
} from '../validation.rules';

export const startOfflineSessionRules = [requireNonEmptyStringChain('otp', { name: 'OTP' })];

export const endOfflineSessionRules = [
  optionalNonEmptyStringChain('notes', { name: 'Notes' }),
  fieldArrayChain('session_media', { name: 'Session media', is_optional: true }),
];
