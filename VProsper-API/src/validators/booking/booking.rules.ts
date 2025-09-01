import { Meta } from 'express-validator';
import {
  fieldDateChain,
  requireNonEmptyStringChain,
  requiredIntegerChain,
} from '../validation.rules';
import { INVALID_SLOT_TIME } from '../../utils/app-messages';
import { SLOT_TIMES_REGEX } from '../../utils/app-constants';

export const slotValueFormatValidation = (input: string, meta: Meta) => {
  if (!SLOT_TIMES_REGEX.test(input)) {
    throw new Error(INVALID_SLOT_TIME);
  }
  return true;
};

export const addBookingRules = [
  requiredIntegerChain('service_id', { name: 'Service ID' }),
  requireNonEmptyStringChain('slot', { name: 'Slot' }).custom(slotValueFormatValidation),
  fieldDateChain('date', { name: 'Date', canNotPast: true }),
];

export const cancelBookingRules = [
  requireNonEmptyStringChain('cancellation_reason', { name: 'Cancellation reason' }),
];
