import { body } from 'express-validator';
import { prepareMessageFromParams } from '../../utils/shared-functions';
import {
  DUPLICATE_VALUE_ERROR_MESSAGE,
  INVALID_ORDER_TYPE,
  REQUIRED_ERROR_MESSAGE,
  TYPE_ARRAY_ERROR_MESSAGE,
  TYPE_BOOLEAN_ERROR_MESSAGE,
  TYPE_NON_EMPTY_STRING_ERROR_MESSAGE,
} from '../../utils/app-messages';
import { optionalNonEmptyStringChain, requireNonEmptyStringChain } from '../validation.rules';
import { IDDLFilter } from '../../data/interfaces/common.interface';

export const checkDuplicateFilterField = (input: IDDLFilter[]) => {
  let fields = [];
  for (const [index, filterOption] of input.entries()) {
    fields.push(filterOption.field);
  }

  for (const [index, value] of fields.entries()) {
    if (fields.indexOf(value) !== index) {
      return false;
    }
  }

  return true;
};

export const getDDListValidationRule = [
  requireNonEmptyStringChain('entity'),
  requireNonEmptyStringChain('data_value'),
  requireNonEmptyStringChain('display_value'),
  optionalNonEmptyStringChain('order').isIn(['DESC', 'ASC']).withMessage(INVALID_ORDER_TYPE),
  body('filters')
    .optional()
    .isArray()
    .withMessage(prepareMessageFromParams(TYPE_ARRAY_ERROR_MESSAGE, [['field_name', 'filters']]))
    .withMessage(prepareMessageFromParams(TYPE_ARRAY_ERROR_MESSAGE, [['field_name', 'filters']]))
    .custom((input, meta) => {
      if (!input) {
        return true;
      }
      return checkDuplicateFilterField(input);
    })
    .withMessage(
      prepareMessageFromParams(DUPLICATE_VALUE_ERROR_MESSAGE, [['field_name', 'filters field']])
    ),
  requireNonEmptyStringChain('filters.*.field', { name: 'filter field' }),
  body('filters.*.value')
    .exists()
    .withMessage(
      prepareMessageFromParams(TYPE_BOOLEAN_ERROR_MESSAGE, [
        ['field_name', 'filters case_sensitive'],
      ])
    ),
  body('filters.*.case_sensitive')
    .optional()
    .isBoolean({ strict: true })
    .withMessage(
      prepareMessageFromParams(TYPE_BOOLEAN_ERROR_MESSAGE, [
        ['field_name', 'filters case_sensitive'],
      ])
    ),
];
