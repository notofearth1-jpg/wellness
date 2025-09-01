import { ITokenExpiredTime } from '../data/interfaces/jwt/jwt.interface';
import { TUserType } from '../data/types/common/common.type';
import {
  ADDRESS_PROOF,
  APPLICATION_STATUS,
  APP_CONTENT_TYPE,
  BOOKING_STATUS,
  BOOKING_STATUS_LABEL,
  IDENTIFY_PROOF,
  INTERVAL_UNIT_CONFIG_VALUE,
  NOTIFICATION_FOR,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_TRANSACTION_STATUS_LABEL,
  PAYOUT_MODE,
  PAYOUT_PAYMENT_STATUS,
  REPORT_ID,
  SERVICE_FOR_GENDER,
  SLOT_DAYS,
  STATIC_ROLE,
  SYSTEM_CONFIGURATION_KEYS,
  USER_TYPE,
} from './app-enumeration';

// Region JWT
export const JWT_SECRET_KEY = 'JWT_SECRET_KEY';

export const USER_JWT_EXPIRATION_TIME = new Map<TUserType, ITokenExpiredTime>([
  [USER_TYPE.administrator, { tokenTime: 1800, refreshTokenTime: 172800 }],
]);

export const JWT_EXPIRED_ERROR_NAME = 'TokenExpiredError';
export const JWT_EXPIRED_ERROR_MESSAGES = {
  invalidToken: 'invalid token',
  jwtMalformed: 'jwt malformed',
  jwtSignatureIsRequired: 'jwt signature is required',
  jwtAudienceInvalid: 'jwt audience invalid',
  jwtIssuerInvalid: 'jwt issuer invalid',
  jwtIdInvalid: 'jwt id invalid',
  jwtSubjectInvalid: 'jwt subject invalid',
};
// End Region

export const BOOKING_SLOT_CONFLICT_ERROR_NAME = 'BookingSlotConflict';
export const HAS_SUBSCRIPTION_ERROR_NAME = 'HasSubscription';
export const PASSORD_SOLT = 10;
export const MAXIMUM_FREE_BOOKING_LIMIT_EXCEEDED = 'MaxFreeAttempts';
export const ENCRYPTION_DECRYPTION_FAIL = 'EncryptionDecryptionFail';

export const PASSWORD_REGEX =
  /(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@$!%*#?&])[a-zA-Z0-9@$!%*#?&]+/g;

export const USER_TYPE_LIST = Object.keys(USER_TYPE)
  .filter((key) => isNaN(Number(key)))
  .map((key) => USER_TYPE[key as keyof typeof USER_TYPE]);

export const USER_STATUS = {
  PendigVerification: 1,
  Verified: 2,
  ProfileCompleted: 3,
};

export const USER_STATUS_LABEL = {
  [USER_STATUS.PendigVerification]: 'Pending Verification',
  [USER_STATUS.Verified]: 'Verified',
  [USER_STATUS.ProfileCompleted]: 'Profile Completed',
};

export const USER_TYPE_LABEL = {
  [STATIC_ROLE.SuperAdmin]: 'Super Admin',
  [STATIC_ROLE.Customer]: 'Customer',
  [STATIC_ROLE.Trainer]: 'Trainer',
};

export const MAX_RESEND_OTP_COUNT = 3;
export const MAX_OTP_REJECTION_COUNT = 3;

export const APPLICATION_STATUS_LIST = [
  APPLICATION_STATUS.Draft,
  APPLICATION_STATUS.SubmittedForReview,
  APPLICATION_STATUS.ReviewInProgress,
  APPLICATION_STATUS.ChangeRequested,
  APPLICATION_STATUS.ScheduledInterview,
  APPLICATION_STATUS.Hold,
  APPLICATION_STATUS.Rejected,
  APPLICATION_STATUS.Approved,
  APPLICATION_STATUS.Archive,
  APPLICATION_STATUS.Locked,
  APPLICATION_STATUS.PartialApproved,
];

export const IDENTITY_PROOF_LIST = [
  IDENTIFY_PROOF.PanCard,
  IDENTIFY_PROOF.AadhaarCard,
  IDENTIFY_PROOF.DrivingLicence,
  IDENTIFY_PROOF.ElectionCard,
];

export const ADDRESS_PROOF_LIST = [ADDRESS_PROOF.AadhaarCard, ADDRESS_PROOF.ElectionCard];

export const APPLICATION_STATUS_LABEL = {
  [APPLICATION_STATUS.Draft]: 'Draft',
  [APPLICATION_STATUS.SubmittedForReview]: 'Submitted For Review',
  [APPLICATION_STATUS.ReviewInProgress]: 'Review In Progress',
  [APPLICATION_STATUS.ChangeRequested]: 'Change Requested',
  [APPLICATION_STATUS.ScheduledInterview]: 'Scheduled Interview',
  [APPLICATION_STATUS.Hold]: 'Hold',
  [APPLICATION_STATUS.Rejected]: 'Rejected',
  [APPLICATION_STATUS.Approved]: 'Approved',
  [APPLICATION_STATUS.Archive]: 'Archive',
  [APPLICATION_STATUS.Locked]: 'Locked',
  [APPLICATION_STATUS.PartialApproved]: 'Partial Approved',
};

export const APPLICATION_KEYCODE_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export const SERVICE_FOR_GENDER_LABEL = {
  [SERVICE_FOR_GENDER.Male]: 'Male',
  [SERVICE_FOR_GENDER.Female]: 'Female',
  [SERVICE_FOR_GENDER.Both]: 'Both',
};

export const SLOT_DAYS_LIST = [
  SLOT_DAYS.Mon,
  SLOT_DAYS.Tue,
  SLOT_DAYS.Wed,
  SLOT_DAYS.Thu,
  SLOT_DAYS.Fri,
  SLOT_DAYS.Sat,
  SLOT_DAYS.Sun,
];

export const SLOT_TIMES_REGEX = /^(?:0[1-9]|1[0-2]):([0-5][0-9]) (AM|PM)$/i;

export const INTERVAL_UNIT_CONFIG_VALUE_DAYS = {
  [INTERVAL_UNIT_CONFIG_VALUE.Hours]: 1 / 24,
  [INTERVAL_UNIT_CONFIG_VALUE.Months]: 30,
  [INTERVAL_UNIT_CONFIG_VALUE.Weeks]: 7,
  [INTERVAL_UNIT_CONFIG_VALUE.Days]: 1,
};

export const SERVICE_FOR_GENDER_ID = {
  [SERVICE_FOR_GENDER.Male]: 1,
  [SERVICE_FOR_GENDER.Female]: 2,
  [SERVICE_FOR_GENDER.Both]: 3,
};

export const APP_CONTENT_TYPE_CONFIG_KEYS = {
  [APP_CONTENT_TYPE.AboutVp]: SYSTEM_CONFIGURATION_KEYS.AboutVp,
  [APP_CONTENT_TYPE.PrivacyPolicy]: SYSTEM_CONFIGURATION_KEYS.PrivacyPolicy,
  [APP_CONTENT_TYPE.TermsOfService]: SYSTEM_CONFIGURATION_KEYS.TermsOfService,
  [APP_CONTENT_TYPE.VPContact]:
    SYSTEM_CONFIGURATION_KEYS.VPContactNumber +
    '||' +
    SYSTEM_CONFIGURATION_KEYS.VPEmailAddress +
    '||' +
    SYSTEM_CONFIGURATION_KEYS.VPAddress,
};

export const BOOKING_STATUS_LIST = [
  BOOKING_STATUS.AwaitingConfirmation,
  BOOKING_STATUS.BookingConfirmed,
  BOOKING_STATUS.Cancelled,
  BOOKING_STATUS.Failed,
];

export const GET_ROLE_BY_NOTIFICATION_FOR = {
  [NOTIFICATION_FOR.All]: [STATIC_ROLE.Customer, STATIC_ROLE.Trainer],
  [NOTIFICATION_FOR.User]: [STATIC_ROLE.Customer],
  [NOTIFICATION_FOR.Trainer]: [STATIC_ROLE.Trainer],
};

export const GET_BOOKING_STATUS_LABEL_BY_STATUS_ID = {
  [BOOKING_STATUS.AwaitingConfirmation]: BOOKING_STATUS_LABEL.AwaitingConfirmation,
  [BOOKING_STATUS.BookingConfirmed]: BOOKING_STATUS_LABEL.BookingConfirmed,
  [BOOKING_STATUS.Cancelled]: BOOKING_STATUS_LABEL.Cancelled,
  [BOOKING_STATUS.Failed]: BOOKING_STATUS_LABEL.Failed,
};

export const BOOKING_DISPLAY_DATE_RANGE = 7;

export const GET_PAYMENT_TRANSACTION_STATUS_LABEL = {
  [PAYMENT_TRANSACTION_STATUS.Initiated]: PAYMENT_TRANSACTION_STATUS_LABEL.Initiated,
  [PAYMENT_TRANSACTION_STATUS.Captured]: PAYMENT_TRANSACTION_STATUS_LABEL.Captured,
  [PAYMENT_TRANSACTION_STATUS.Failed]: PAYMENT_TRANSACTION_STATUS_LABEL.Failed,
  [PAYMENT_TRANSACTION_STATUS.Refunded]: PAYMENT_TRANSACTION_STATUS_LABEL.Refunded,
};

export const DEBUG_MODE_OTP = '9595';

export const TRAINER_REPORT_LIST = [
  REPORT_ID.TotalRevenue,
  REPORT_ID.TotalSession,
  REPORT_ID.MonthlyServiceRevenue,
  REPORT_ID.TopServices,
  REPORT_ID.ServiceCategoryWiseSession,
  REPORT_ID.TrainerRating,
];

export const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const PAYOUT_PAYMENT_STATUS_LABEL = {
  [PAYOUT_PAYMENT_STATUS.queued]: 'Queued',
  [PAYOUT_PAYMENT_STATUS.pending]: 'Pending',
  [PAYOUT_PAYMENT_STATUS.rejected]: 'Rejected',
  [PAYOUT_PAYMENT_STATUS.processing]: 'Processing',
  [PAYOUT_PAYMENT_STATUS.processed]: 'Processed',
  [PAYOUT_PAYMENT_STATUS.cancelled]: 'Cancelled',
  [PAYOUT_PAYMENT_STATUS.reversed]: 'Reversed',
  [PAYOUT_PAYMENT_STATUS.failed]: 'Failed',
};

export const PAYOUT_MODE_LABEL = {
  [PAYOUT_MODE.NEFT]: 'NEFT',
  [PAYOUT_MODE.RTGS]: 'RTGS',
  [PAYOUT_MODE.IMPS]: 'IMPS',
  [PAYOUT_MODE.card]: 'Card',
};
