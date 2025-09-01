import { Meta, ValidationChain, body } from 'express-validator';
import {
  fieldArrayChain,
  optionalIntegerChain,
  requireNonEmptyStringChain,
  requiredIntegerChain,
  stringMinMaxValidation,
  uniqueValueArrayChain,
} from '../validation.rules';
import { USER_INFO_TYPE } from '../../utils/app-enumeration';
import {
  IDobOption,
  IHealthQuestionnaireOption,
  TUserInformationOption,
  TUserInformationSingleOption,
} from '../../data/interfaces/profile.interface';
import {
  ALTER_NUMBER_NUMERIC_VALUE,
  DUPLICATE_QUESTION,
  DUPLICATE_USER_INFO_TYPE,
  INVALID_EMAIL,
  INVALID_USER_INFO_TYPE,
  REQUIRED_ERROR_MESSAGE,
  INVALID_DATE,
  USER_INFO_OPTION_VALUE_REQUIRED,
} from '../../utils/app-messages';
import { prepareMessageFromParams, validateDateString } from '../../utils/shared-functions';

export const checkDuplicateQuestion = (input: IHealthQuestionnaireOption['value'], meta: Meta) => {
  if (!input) {
    return true;
  }

  let questionIds: number[] = [];
  for (const [index, hq] of input.entries()) {
    questionIds.push(hq?.question_id);
  }

  for (const [index, value] of questionIds.entries()) {
    if (questionIds.indexOf(value) !== index) {
      throw new Error(DUPLICATE_QUESTION);
    }
  }
  return true;
};

const validateDateFormat = (input: IDobOption['value'], meta: Meta) => {
  try {
    if (!validateDateString(input)) {
      throw new Error(INVALID_DATE);
    }
    return true;
  } catch (e) {
    throw new Error(INVALID_DATE);
  }
};

const validateUserInfoValue = async (input: TUserInformationSingleOption, meta: Meta) => {
  let validations: ValidationChain[] = [];
  let errors = [];

  if (!(input?.type && input?.value)) {
    throw new Error(
      prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'Type and Value']])
    );
  }
  switch (input?.type) {
    case USER_INFO_TYPE.FullName:
      validations = [
        stringMinMaxValidation('', {
          name: 'full name',
          min: 2,
          max: 100,
          is_required: true,
        }),
      ];
      break;
    case USER_INFO_TYPE.Email:
      validations = [
        stringMinMaxValidation('', {
          name: 'email',
          min: 3,
          max: 75,
          is_required: true,
        })
          .isEmail()
          .withMessage(INVALID_EMAIL),
      ];
      break;
    case USER_INFO_TYPE.BloodGroup:
      validations = [
        stringMinMaxValidation('', {
          name: 'blood group',
          min: 1,
          max: 5,
          is_required: true,
        }),
      ];
      break;
    case USER_INFO_TYPE.Alternate:
      validations = [
        requireNonEmptyStringChain('alternate_phone')
          .matches('^[0-9]+$')
          .withMessage(ALTER_NUMBER_NUMERIC_VALUE),
        requiredIntegerChain('relation_id'),
      ];
      break;
    case USER_INFO_TYPE.Address:
      validations = [
        optionalIntegerChain('id'),
        stringMinMaxValidation('address_label', {
          min: 2,
          max: 50,
          is_required: true,
        }),
        stringMinMaxValidation('address_line_1', {
          min: 2,
          max: 50,
          is_required: true,
        }),
        stringMinMaxValidation('address_line_2', {
          min: 2,
          max: 50,
          is_required: true,
        }),
        // may be we need this in future
        // stringMinMaxValidation('address_line_3', {
        //   min: 2,
        //   max: 50,
        // }),
        stringMinMaxValidation('city', {
          min: 2,
          max: 50,
          is_required: true,
        }),
        requiredIntegerChain('state_id'),
        requiredIntegerChain('country_id'),
        stringMinMaxValidation('postcode', {
          min: 2,
          max: 10,
          is_required: true,
        }),
      ];
      break;
    case USER_INFO_TYPE.Gender:
      validations = [requiredIntegerChain('', { name: 'gender' })];
      break;
    case USER_INFO_TYPE.Dob:
      validations = [
        requireNonEmptyStringChain('', { name: 'date' }),
        body().custom(validateDateFormat),
      ];
      break;
    case USER_INFO_TYPE.HealthQuestionnaire:
      validations = [
        fieldArrayChain('', { name: 'health questionnaire' }),
        requiredIntegerChain('*.question_id', { name: 'question_id' }),
        stringMinMaxValidation('*.answer', {
          name: 'answer',
          min: 2,
          max: 100,
          is_required: true,
        }),
        body('').custom(checkDuplicateQuestion),
      ];
      break;
    case USER_INFO_TYPE.Category:
      validations = [
        uniqueValueArrayChain('', { name: 'category', min: 1 }),
        requiredIntegerChain('*', { name: 'category' }),
      ];
      break;
    case USER_INFO_TYPE.Languages:
      validations = [
        uniqueValueArrayChain('', { name: 'languages', min: 1 }),
        requiredIntegerChain('*', { name: 'language' }),
      ];
      break;
    default:
      break;
  }

  for (let validation of validations) {
    const result = await validation.run({ body: input.value });
    if (result.context.errors.length) {
      throw new Error(result.context.errors[0].msg);
    }
  }
  return true;
};

const checkDuplicateType = (input: TUserInformationOption, meta: Meta) => {
  let types: string[] = [];
  for (const [index, filterOption] of input.entries()) {
    types.push(filterOption.type);
  }

  for (const [index, value] of types.entries()) {
    if (types.indexOf(value) !== index) {
      throw new Error(DUPLICATE_USER_INFO_TYPE);
    }
  }
  return true;
};

const userInfoTypes = (Object.values(USER_INFO_TYPE) as Array<USER_INFO_TYPE>).map(
  (value) => value
);

export const saveUserInformationValidationRule = [
  body().custom(checkDuplicateType),
  fieldArrayChain('', { name: 'user info' }),
  requireNonEmptyStringChain('*.type', { name: 'type' })
    // We can use mathces function to check exact value match
    // .matches(
    //   /\b(?:alternate|address|gender|dob|health_questionnaire|interest|language)\b/
    // )
    .isIn(userInfoTypes)
    .withMessage(INVALID_USER_INFO_TYPE),
  body('*.value').exists().withMessage(USER_INFO_OPTION_VALUE_REQUIRED),
  body('*').custom((input, meta) => {
    return validateUserInfoValue(input, meta);
  }),
];

export const changeDefaultAddressValidationRule = [requiredIntegerChain('id')];

export const alternatePhoneRule = [
  requireNonEmptyStringChain('alternate_phone')
    .matches('^[0-9]+$')
    .withMessage(ALTER_NUMBER_NUMERIC_VALUE),
];
