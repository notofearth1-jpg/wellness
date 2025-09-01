import { body } from 'express-validator';
import { PASSWORD_REGEX, USER_TYPE_LIST } from '../../utils/app-constants';
import { USER_TYPE } from '../../utils/app-enumeration';
import { prepareMessageFromParams } from '../../utils/shared-functions';
import {
  ALTER_NUMBER_NUMERIC_VALUE,
  MIN_MAX_LENGTH_ERROR_MESSAGE,
  ONLY_NUMERIC,
  REQUIRED_ERROR_MESSAGE,
  TYPE_NON_EMPTY_STRING_ERROR_MESSAGE,
} from '../../utils/app-messages';
import {
  ADMIN_USERNAME_LENGTH_MAX,
  ADMIN_USERNAME_LENGTH_MIN,
  USERNAME_LENGTH_MAX,
  USERNAME_LENGTH_MIN,
} from '../validation.constants';
import { optionalIntegerChain, stringMinMaxValidation } from '../validation.rules';

const usernameRule = body('username')
  .optional()
  .exists()
  .withMessage(prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'username']]))
  .isString()
  .withMessage(
    prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
  )
  .not()
  .isEmpty()
  .withMessage(
    prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
  );
// .matches("^[0-9]+$")
// .withMessage(ONLY_NUMERIC);

export const loginValidationRule = [
  usernameRule.isLength({ min: USERNAME_LENGTH_MIN, max: USERNAME_LENGTH_MAX }).withMessage(
    prepareMessageFromParams(MIN_MAX_LENGTH_ERROR_MESSAGE, [
      ['field_name', 'username'],
      ['min', USERNAME_LENGTH_MIN.toString()],
      ['max', USERNAME_LENGTH_MAX.toString()],
    ])
  ),
];

export const adminLoginValidationRule = [
  body('username')
    .optional()
    .exists()
    .withMessage(prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'username']]))
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    )
    .isLength({ min: ADMIN_USERNAME_LENGTH_MIN, max: ADMIN_USERNAME_LENGTH_MAX })
    .withMessage(
      prepareMessageFromParams(MIN_MAX_LENGTH_ERROR_MESSAGE, [
        ['field_name', 'username'],
        ['min', ADMIN_USERNAME_LENGTH_MIN.toString()],
        ['max', ADMIN_USERNAME_LENGTH_MAX.toString()],
      ])
    ),
];

export const verifyOtpRule = [
  body('username')
    .optional()
    .exists()
    .withMessage(prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'username']]))
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    ),
  body('otp')
    .exists()
    .withMessage(prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'otp']])),
  stringMinMaxValidation('alternate_phone', {
    name: 'Alternate phone',
    min: 10,
    max: 10,
  })
    .matches('^[0-9]+$')
    .withMessage(ALTER_NUMBER_NUMERIC_VALUE),
  optionalIntegerChain('relation_id', { name: 'Relation id' }),
];

export const resendOtpRule = [
  body('username')
    .optional()
    .exists()
    .withMessage(prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'username']]))
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [['field_name', 'username']])
    ),
];

export const changePasswordnValidationRule = [
  body('old_password')
    .exists()
    .withMessage('Old password is required!')
    .matches(PASSWORD_REGEX)
    .withMessage('Invalid old password!'),
  body('new_password')
    .exists()
    .withMessage('New password is required!')
    .isString()
    .withMessage('New password must be a string!')
    .not()
    .isEmpty()
    .withMessage('New password should not be empty string!')
    .matches(PASSWORD_REGEX)
    .withMessage('Invalid new password'),
  body('confirm_password')
    .exists()
    .withMessage('Confirm password is required!')
    .custom(async (confirmPassword, { req }) => {
      if (req.body.new_password !== confirmPassword) {
        throw false;
      }
    })
    .withMessage('Passwords must be same!'),
];

export const refreshTokenValidationRule = [
  body('refresh_token')
    .exists()
    .withMessage(
      prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'refresh_token']])
    )
    .isString()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', 'refresh_token'],
      ])
    )
    .not()
    .isEmpty()
    .withMessage(
      prepareMessageFromParams(TYPE_NON_EMPTY_STRING_ERROR_MESSAGE, [
        ['field_name', 'refresh_token'],
      ])
    ),
];
