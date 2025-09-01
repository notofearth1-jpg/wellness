import { Meta, body } from 'express-validator';
import {
  DUPLICATE_VALUE_ERROR_MESSAGE,
  FIELD_CAN_NOT_BE_PAST,
  INVALID_DATE,
  MIN_MAX_LENGTH_ERROR_MESSAGE,
  REQUIRED_ERROR_MESSAGE,
  TYPE_ARRAY_ERROR_MESSAGE,
  TYPE_ARRAY_NON_EMPTY_ERROR_MESSAGE,
  TYPE_BOOLEAN_ERROR_MESSAGE,
  TYPE_DECIMAL_ERROR_MESSAGE,
  TYPE_INTEGER_ERROR_MESSAGE,
  TYPE_NON_EMPTY_STRING_ERROR_MESSAGE,
} from '../utils/app-messages';
import {
  getLocalDate,
  prepareMessageFromParams,
  validateDateString,
} from '../utils/shared-functions';

interface IValidationOption {
  name?: string;
}

interface IMinMaxStringOption {
  name?: string;
  is_required?: boolean;
  min: number;
  max: number;
}

interface IFieldDateChainOption {
  name?: string;
  canNotPast?: boolean;
  optional?: boolean;
}

interface IValidateDateWithFormat {
  fieldInput: { input: string; meta: Meta };
  name: string;
  options: { canNotPast?: boolean };
}

export const stringMinMaxValidation = (field: string, option: IMinMaxStringOption) =>
  (option.is_required
    ? requireNonEmptyStringChain(field, option)
    : optionalNonEmptyStringChain(field, option)
  )
    .trim()
    .isLength({
      min: option.min,
      max: option.max,
    })
    .withMessage(
      prepareMessageFromParams(MIN_MAX_LENGTH_ERROR_MESSAGE, [
        ['field_name', field],
        ['min', option.min.toString()],
        ['max', option.max.toString()],
      ])
    );

export const requireNonEmptyStringChain = (field: string, option?: IValidationOption) =>
  body(field)
    .exists()
    .withMessage(
      prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
    )
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    );

export const optionalNonEmptyStringChain = (field: string, option?: IValidationOption) =>
  body(field)
    .optional()
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    );

export const optionalIntegerChain = (field: string, option?: IValidationOption) =>
  body(field)
    .optional()
    .isInt()
    .withMessage(
      prepareMessageFromParams(TYPE_INTEGER_ERROR_MESSAGE, [['field_name', option?.name || field]])
    )
    .not()
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_INTEGER_ERROR_MESSAGE, [['field_name', option?.name || field]])
    );

export const requiredIntegerChain = (field: string, option?: IValidationOption) =>
  body(field)
    .exists()
    .withMessage(
      prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
    )
    .isInt()
    .withMessage(
      prepareMessageFromParams(TYPE_INTEGER_ERROR_MESSAGE, [['field_name', option?.name || field]])
    )
    .not()
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_INTEGER_ERROR_MESSAGE, [['field_name', option?.name || field]])
    );

export const requiredDecimalChain = (field: string, option?: IValidationOption) =>
  body(field)
    .exists()
    .withMessage(
      prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
    )
    .isDecimal()
    .withMessage(
      prepareMessageFromParams(TYPE_DECIMAL_ERROR_MESSAGE, [['field_name', option?.name || field]])
    );

export const uniqueValueArrayChain = (
  field: string,
  option?: { name?: string; min?: number; is_optional?: boolean }
) =>
  (option?.is_optional
    ? body(field).optional()
    : body(field)
        .exists()
        .withMessage(
          prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
        )
  )
    .isArray({ min: option?.min ? option.min : 0 })
    .withMessage(
      prepareMessageFromParams(
        option?.min && option.min > 0
          ? TYPE_ARRAY_NON_EMPTY_ERROR_MESSAGE
          : TYPE_ARRAY_ERROR_MESSAGE,
        [['field_name', option?.name || field]]
      )
    )
    .custom((input, meta) => {
      for (const [index, value] of input.entries()) {
        if (input.indexOf(value) !== index) {
          return false;
        }
      }
      return true;
    })
    .withMessage(
      prepareMessageFromParams(DUPLICATE_VALUE_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    );

export const fieldArrayChain = (
  field: string,
  option?: { name?: string; is_optional?: boolean; min?: number }
) =>
  (option?.is_optional
    ? body(field).optional()
    : body(field)
        .exists()
        .withMessage(
          prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
        )
  )
    .isArray({ min: option?.min ? option.min : 0 })
    .withMessage(
      prepareMessageFromParams(TYPE_ARRAY_NON_EMPTY_ERROR_MESSAGE, [
        ['field_name', option?.name || field],
      ])
    );

export const booleanChain = (field: string, option?: { is_optional?: boolean; name: string }) =>
  (option?.is_optional
    ? body(field).optional()
    : body(field)
        .exists()
        .withMessage(
          prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', option?.name || field]])
        )
  )
    .isBoolean({ strict: true })
    .withMessage(
      prepareMessageFromParams(TYPE_BOOLEAN_ERROR_MESSAGE, [['field_name', option?.name || field]])
    );

const validateDateWithFormat = (validator: IValidateDateWithFormat) => {
  const { input, meta } = validator.fieldInput;
  const { name } = validator;
  const { canNotPast } = validator.options;

  if (!validateDateString(input)) {
    throw new Error(INVALID_DATE);
  }
  if (canNotPast) {
    const [day, month, year] = input.split('/').map(Number);
    if (new Date(year, month - 1, day) < new Date(getLocalDate().setHours(0, 0, 0, 0))) {
      throw new Error(prepareMessageFromParams(FIELD_CAN_NOT_BE_PAST, [['field', name]]));
    }
  }
  return true;
};

export const fieldDateChain = (field: string, option?: IFieldDateChainOption) => {
  const customProps = {
    name: option?.name || field,
    options: option || {},
  };
  return (
    option?.optional
      ? body(field).optional()
      : body(field)
          .exists()
          .withMessage(
            prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [
              ['field_name', option?.name || field],
            ])
          )
  ).custom((input, meta) =>
    validateDateWithFormat({ ...customProps, fieldInput: { input, meta } })
  );
};
