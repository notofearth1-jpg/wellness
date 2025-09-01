import { Meta } from 'express-validator';
import { SLOT_DAYS_LIST, SLOT_TIMES_REGEX } from '../../utils/app-constants';
import {
  DUPLICATE_VALUE_ERROR_MESSAGE,
  INVALID_SLOT_DAY,
  INVALID_SLOT_TIME,
  INVALID_VALUE,
} from '../../utils/app-messages';
import {
  fieldArrayChain,
  fieldDateChain,
  requireNonEmptyStringChain,
  requiredIntegerChain,
} from '../validation.rules';
import { prepareMessageFromParams } from '../../utils/shared-functions';
import { ISlotDayConfiguration } from '../../data/interfaces/common.interface';

export const duplicateSlotDayValidation = (input: ISlotDayConfiguration[], meta: Meta) => {
  let slotDaysList: string[] = [];
  for (let slotDay of input) {
    if (!slotDaysList.includes(slotDay.day)) {
      slotDaysList.push(slotDay.day);
    } else {
      throw new Error(
        prepareMessageFromParams(DUPLICATE_VALUE_ERROR_MESSAGE, [['field_name', 'slot days']])
      );
    }
  }
  return true;
};

export const duplicateSlotValidation = (input: ISlotDayConfiguration['slot'], meta: Meta) => {
  if (input.filter((objSlot, index, slotList) => slotList.indexOf(objSlot) !== index).length > 0) {
    throw new Error(
      prepareMessageFromParams(DUPLICATE_VALUE_ERROR_MESSAGE, [['field_name', 'slot value']])
    );
  }

  return true;
};

export const slotValueFormatValidation = (input: ISlotDayConfiguration['slot'], meta: Meta) => {
  for (let slotTime of input) {
    if (!SLOT_TIMES_REGEX.test(slotTime)) {
      throw new Error(INVALID_SLOT_TIME);
    }
  }
  return true;
};

export const addUpdateTrainerScheduleRules = [
  fieldDateChain('from_date', { name: 'From date', canNotPast: true, optional: true }),
  fieldDateChain('to_date', { name: 'From date', canNotPast: true, optional: true }),
  fieldArrayChain('day_slot_configuration', { name: 'Day slot configuration', min: 1 }).custom(
    duplicateSlotDayValidation
  ),
  requireNonEmptyStringChain('day_slot_configuration.*.day', {
    name: 'Slot day',
  })
    .isIn(SLOT_DAYS_LIST)
    .withMessage(INVALID_SLOT_DAY),
  fieldArrayChain('day_slot_configuration.*.slot', { name: 'Slot' })
    .custom(duplicateSlotValidation)
    .custom(slotValueFormatValidation),
  requireNonEmptyStringChain('day_slot_configuration.*.slot.*', { name: 'Slot value' }),
  requireNonEmptyStringChain('is_available', { name: 'Is available' })
    .isIn(['0', '1'])
    .withMessage(INVALID_VALUE),
];

export const addTrainerScheduleRules = [
  requiredIntegerChain('service_id', { name: 'Service id' }),
  ...addUpdateTrainerScheduleRules,
];

export const updateTrainerScheduleRules = [...addUpdateTrainerScheduleRules];
