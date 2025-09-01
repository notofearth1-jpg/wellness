import { Meta, body } from 'express-validator';
import {
  booleanChain,
  fieldArrayChain,
  optionalIntegerChain,
  optionalNonEmptyStringChain,
  requiredIntegerChain,
  stringMinMaxValidation,
  uniqueValueArrayChain,
} from '../validation.rules';
import { getLocalDate, validateDateString } from '../../utils/shared-functions';
import {
  BIRTH_DATE_MUST_BE_PAST,
  INVALID_ADDRESS_PROOF,
  INVALID_CERTIFICATE_OBJECT,
  INVALID_DATE,
  INVALID_IDENTITY_PROOF,
  INVALID_REVIEW_SECTION,
  INVALID_SECTION_REVIEW_STATUS,
} from '../../utils/app-messages';
import { checkDuplicateQuestion } from '../profile/profile.rule';
import { ADDRESS_PROOF_LIST, IDENTITY_PROOF_LIST } from '../../utils/app-constants';
import { IAddCertificatePayload } from '../../data/interfaces/common.interface';
import { REVIEW_SECTION, REVIEW_SECTION_STATUS } from '../../utils/app-enumeration';

export const addressValidationRule = [
  stringMinMaxValidation('address.address_line_1', {
    name: 'Address line 1',
    min: 2,
    max: 50,
  }),
  stringMinMaxValidation('address.address_line_2', {
    name: 'Address line 2',
    min: 2,
    max: 50,
  }),
  // may be we need this in future
  // stringMinMaxValidation('address.address_line_3', {
  //   name: 'Address line 3',
  //   min: 2,
  //   max: 50,
  // }),
  stringMinMaxValidation('address.city', {
    name: 'City',
    min: 2,
    max: 50,
  }),
  optionalIntegerChain('address.state_id', { name: 'State id' }),
  stringMinMaxValidation('address.postcode', {
    name: 'Postcode',
    min: 2,
    max: 10,
  }),
];

const validateDobDateFormat = (input: string, meta: Meta) => {
  try {
    if (!validateDateString(input)) {
      throw new Error(INVALID_DATE);
    }
    const [day, month, year] = input.split('/').map(Number);
    const inputDate = new Date(year, month - 1, day);
    const currentDate = getLocalDate();
    if (inputDate > currentDate) {
      throw new Error(BIRTH_DATE_MUST_BE_PAST);
    }
    return true;
  } catch (e: any) {
    throw new Error(
      e?.message === BIRTH_DATE_MUST_BE_PAST ? BIRTH_DATE_MUST_BE_PAST : INVALID_DATE
    );
  }
};

const validateCertifcates = (input: IAddCertificatePayload[], meta: Meta) => {
  for (const certificate of input) {
    if (
      !(
        certificate.exp_year &&
        certificate.exp_month &&
        certificate.type &&
        certificate.certificate_image_url
      )
    ) {
      throw new Error(INVALID_CERTIFICATE_OBJECT);
    }
  }
  return true;
};

export const saveUserTrainerApplicationRules = [
  booleanChain('framework_consent', { name: 'Framework consent', is_optional: true }),
  uniqueValueArrayChain('skill_set', { name: 'Skill set', is_optional: true }),
  uniqueValueArrayChain('preferred_location', { name: 'Preferred location', is_optional: true }),
  ...addressValidationRule,
  optionalIntegerChain('gender', { name: 'Gender' }),
  body('dob').optional().custom(validateDobDateFormat),
  booleanChain('is_marketing_partner', { name: 'Is marketing partner', is_optional: true }),
  fieldArrayChain('health_questionnaire', { name: 'health questionnaire', is_optional: true }),
  requiredIntegerChain('health_questionnaire.*.question_id', { name: 'question_id' }),
  stringMinMaxValidation('health_questionnaire.*.answer', {
    name: 'answer',
    min: 2,
    max: 100,
    is_required: true,
  }),
  body('health_questionnaire').custom(checkDuplicateQuestion),
  booleanChain('has_own_session_space', { name: 'Has own session space', is_optional: true }),
  booleanChain('has_space_for_rent', { name: 'Has space for rent', is_optional: true }),
  optionalIntegerChain('identity_document_id', { name: 'Identity document id' })
    .isIn(IDENTITY_PROOF_LIST)
    .withMessage(INVALID_IDENTITY_PROOF),
  optionalNonEmptyStringChain('identity_document_image_url', {
    name: 'Identity document image url',
  }),
  optionalIntegerChain('address_document_id', { name: 'Address document id' })
    .isIn(ADDRESS_PROOF_LIST)
    .withMessage(INVALID_ADDRESS_PROOF),
  optionalNonEmptyStringChain('address_document_image_url', { name: 'Address document image url' }),
  fieldArrayChain('certificates', { name: 'Certificates', is_optional: true }).custom(
    validateCertifcates
  ),
  requiredIntegerChain('certificates.*.type', { name: 'type' }),
  requiredIntegerChain('certificates.*.exp_month', { name: 'Expiry month' }),
  requiredIntegerChain('certificates.*.exp_year', { name: 'Expiry year' }),
  optionalNonEmptyStringChain('certificates.*.certificate_image_url', {
    name: 'Certificate image url',
  }),
  optionalNonEmptyStringChain('keycode_document_url', {
    name: 'Keycode document url',
  }),
  uniqueValueArrayChain('overview_section_status.completed', {
    name: 'Completed overview section status',
    is_optional: true,
  }),
  uniqueValueArrayChain('overview_section_status.in_progress', {
    name: 'In progress overview section status',
    is_optional: true,
  }),
];

export const changeApplicationStatusRules = [
  optionalIntegerChain('status', { name: 'Status' }),
  optionalNonEmptyStringChain('reason', {
    name: 'Reason',
  }),
  fieldArrayChain('section_review_status', {
    name: 'Section review status',
    is_optional: true,
  }),
  requiredIntegerChain('section_review_status.*.section', { name: 'Review section' })
    .isIn([
      REVIEW_SECTION.AddressProof,
      REVIEW_SECTION.IdentityProof,
      REVIEW_SECTION.IdentityVerification,
    ])
    .withMessage(INVALID_REVIEW_SECTION),
  requiredIntegerChain('section_review_status.*.status', { name: 'Section review status' })
    .isIn([REVIEW_SECTION_STATUS.Approved, REVIEW_SECTION_STATUS.Rejected])
    .withMessage(INVALID_SECTION_REVIEW_STATUS),
  optionalNonEmptyStringChain('section_review_status.*.reason', {
    name: 'Section review reason',
  }),
];
