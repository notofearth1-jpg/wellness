import { SLOT_DAYS_LIST } from './app-constants';
import { prepareMessageFromParams } from './shared-functions';

export const DEFAULT_STATUS_CODE_SUCCESS = 200;
export const DEFAULT_STATUS_SUCCESS = 'success';
export const DEFAULT_STATUS_SUCCESS_SMS = 'Success';

export const DEFAULT_STATUS_CODE_CREATED = 201;

export const DEFAULT_STATUS_CODE_ERROR = 500;
export const DEFAULT_STATUS_ERROR = 'error';
export const UNKNOWN_ERROR_TRY_AGAIN = 'An unknown error occurred! Please try again.';

export const BAD_REQUEST_CODE = 400;
export const BAD_REQUEST_MESSAGE = 'Bad request!';

export const UNAUTHORIZED_ACCESS_CODE = 401;
export const UNAUTHORIZED_ACCESS_MESSAGE = 'Unauthorized Access!';

export const FORBIDDEN_CODE = 403;

export const NOT_FOUND_CODE = 404;
export const UNPROCESSABLE_ENTITY_CODE = 422;
export const NOT_FOUND_MESSAGE = 'Not found!';
export const VALIDATION_FAILD = 'Validation Faild!';

export const USER_NOT_FOUND = 'User not found!';
export const INVALID_USERNAME_PASSWORD = 'Invalid username or password!';
export const INACTIVE_USER = 'User is inactive!';
export const PASSWORD_REQUIRED = 'Password is required!';
export const USER_NOT_FOUND_WITH_REFRESH_TOKEN = 'User not found with refresh token!';
export const AUTHORIZATION_TOKEN_IS_REQUIRED = 'Authorization token is required!';
export const INVALID_OTP = 'Invalid OTP!';
export const OTP_EXPIRED = 'The OTP has expired!';
export const OTP_VALIDATED = 'Welcome to V Prosper!';
export const ALT_OTP_VALIDATED = 'Your alternate mobile number has been verified.';
export const PASSWORD_UPDATED_SUCCESS = 'Password updated successfully.';

export const USER_CREATED_SUCCESS = 'User created successfully';
export const OTP_SEND_SUCCESS = 'OTP has been successfully sent to the provided mobile number';

export const REQUIRED_ERROR_MESSAGE = '<<field_name>> is required!';
export const TYPE_NON_EMPTY_STRING_ERROR_MESSAGE = '<<field_name>> must be a non empty string!';
export const MIN_MAX_LENGTH_ERROR_MESSAGE =
  '<<field_name>> must be a <<min>> to <<max>> characters!';
export const TYPE_ARRAY_ERROR_MESSAGE = '<<field_name>> must be an array!';
export const TYPE_BOOLEAN_ERROR_MESSAGE = '<<field_name>> must be a boolean!';
export const TYPE_INTEGER_ERROR_MESSAGE = '<<field_name>> must be an integer!';
export const TYPE_DECIMAL_ERROR_MESSAGE = '<<field_name>> must be a decimal!';
export const TYPE_ARRAY_NON_EMPTY_ERROR_MESSAGE = '<<field_name>> must be an non empty array!';
export const DUPLICATE_VALUE_ERROR_MESSAGE = 'Duplicate <<field_name>> found!';

export const OTP_RESEND_MAX_LIMIT_EXCCEDED =
  'The maximum limit for resending OTP has been surpassed';

export const DDL_CUSTOMIZATION_NOT_APPLICABLE =
  'DDL customization is not applicable for this entity!';
export const ENTITY_NOT_FOUND = 'Entity not found!';
export const DATA_COLUMN_NOT_FOUND = 'The specified entity does not contain the data column!';
export const SORT_COLUMN_NOT_FOUND = 'The specified entity does not contain the sort column!';
export const INVALID_ORDER_TYPE = 'Invalid Order! The sorting order should be either DESC or ASC';
export const FILTER_FIELD_COLUMN_NOT_FOUND =
  'The specified entity does not contain the filter field column!';
export const INVALID_IS_ACTIVE_FILTER_VALUE = 'Invalid value for is active filter!';
export const ONLY_NUMERIC = 'Accept only numerical values!';
export const ALTER_NUMBER_NUMERIC_VALUE = 'Accept only numerical values for alternate number!';
export const INVALID_USER_INFO_TYPE = 'The given type is not valid!';
export const DUPLICATE_USER_INFO_TYPE =
  'Duplicate type has been detected! Options cannot share the same type';
export const USER_INFO_OPTION_VALUE_REQUIRED = 'Value is mandatory within the option!';
export const DUPLICATE_QUESTION =
  'Duplicate question id found! Questionnaire list cannot have the same question id';
export const INVALID_DATE = 'Invalid date! Date must be valid and correct DD/MM/YYYY format';
export const BIRTH_DATE_MUST_BE_PAST = 'The birth date provided must be in the past';
export const INVALID_EMAIL = 'Invalid email!';
export const FIELD_NOT_FOUND = '<<field>> not found!';
export const FIELD_CREATE_SUCCESS = '<<field>> created successfully';
export const FIELD_ALREADY_EXISTS = '<<field>> already exists';
export const FIELD_DELETED_SUCCESS = '<<field>> deleted successfully';
export const FIELD_RESTORED_SUCCESS = '<<field>> restored successfully';
export const FIELD_DELETED_FAIL = 'Failed to Delete <<field>>!';
export const FIELD_UPDATED_SUCCESS = '<<field>> updated successfully';
export const FIELD_WRONG_USER_TYPE = '<<field>> is not <<user_type>>';
export const FIELD_UPDATED_FAIL = 'Failed to update <<field>>!';
export const FIELD_REQUIRE = '<<field>> is require!';
export const STATE_NOT_FOUND_FOR_COUNTRY = 'State not found based on the provided country!';
export const DELETE_DEFAULT_ADDRESS = 'Deleting the default address is not allowed!';
export const ADDRESS_DELETE_SUCCESS = 'Address deleted successfully';
export const ADDRESS_DEFAULT_SUCCESS = 'Default address change successfully.';
export const INTERNAL_SERVER_ERROR = 'Internal Server Error.';
export const MIN_MAX_VALIDATION = 'Minimum age should not be greater than maximum age!';
export const HIGHTLIGHT_NOT_FOUND = 'Highlight not found!';
export const HIGHLIGHTS_CREATE_SUCCESS = 'Highlight created successfully.';
export const HIGHLIGHT_UPDATED_SUCCESSFULLY = 'Highlight updated successfully.';
export const UPDATED_SUCCESSFULLY = 'Updated successfully.';
export const FAILED_TO_UPDATE = 'Failed to update!';
export const HIGHLIGHTREVIEW_CREATED_SUCCESSFULLY = 'Highlight created successfully.';
export const SEARCHHISTORY_CREATED_SUCCESSFULLY = 'Search history successfully.';
export const LIBRARY_CONTENT_UPDATED_SUCCESSFULLY = 'Library content updated successfully.';
export const LIBRARY_CONTENT_CREATE_SUCCESS = 'Library content created successfully.';
export const LIBRARY_DIRECTORY_UPDATED_SUCCESSFULLY = 'Library directory updated successfully.';
export const LIBRARY_DIRECTORY_CREATE_SUCCESS = 'Library directory created successfully.';
export const LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY =
  'Library directory content updated successfully.';
export const LIBRARY_DIRECTORY_CONTENT_CREATE_SUCCESS =
  'Library directory content created successfully.';
export const NOT_FOUND = 'Not Found';
export const ID_IS_REQUIRED = 'Id is required';
export const FAIL_DELETE_IMAGE = 'Failed to delete image';
export const SUCCESS_DELETE_IMAGE = 'Image deleted successfully';
export const SYSTEM_CONFIG_SUCCESS = 'System configrations updated successfully';
export const REMOVE_SERVICE_FAVORITES = 'Service has been removed from the Favorites';
export const ADD_SERVICE_FAVORITES = 'Service has added to the Favorites';
export const REMOVE_LIBRARY_FAVORITES = 'Library has been removed from the Favorites';
export const ADD_LIBRARY_FAVORITES = 'Library has added to the Favorites';
export const CAN_NOT_MODIFY_APPLICATION = 'You cannot modify the application!';
export const CAN_NOT_MODIFY_APPLICATION_AFTER_APPROVED =
  'You cannot create the application after approved!';
export const CAN_NOT_GENERATE_KEYCODE = 'You cannot generate the keycode!';
export const KEYCODE_GENERATE_LIMIT_EXCEEDED =
  'Keycode refresh limit exceeded! Your application has been locked. Please reach out to the System Administrator for assistance.';
export const INVALID_APPLICATION_STATUS = 'Invalid application status!';
export const INVALID_IDENTITY_PROOF = 'Invalid identity proof!';
export const INVALID_ADDRESS_PROOF = 'Invalid address proof!';
export const INVALID_CERTIFICATE_YEAR =
  'Invalid certificate year! Certificate year must be between <<min_year>> and <<max_year>>.';
export const INVALID_CERTIFICATE_DATE = 'Invalid certificate date!';
export const INVALID_CERTIFICATE_OBJECT =
  'Invalid certificate object! The certificate should include the exp_month, exp_year, type, and certificate_image_url. ';
export const CAN_NOT_RESUBMIT_APPLICATION =
  'Your application has been rejected! Please wait an additional <<days>> before reapplying.';
export const INVALID_SECTION_REVIEW_STATUS = 'Invalid section review status!';
export const INVALID_REVIEW_SECTION = 'Invalid review section!';
export const MULTIPLE_SECTION_FOR_THE_SAME_SECTION =
  'Multiple statuses found for the same section! Please ensure only one status is provided per section.';
export const REJECTION_DATE_NOT_FOUND_FOR_REJECTED_APPLICATION =
  'Rejection date not found for rejected application!';
export const FIELD_CAN_NOT_BE_PAST = '<<field>> can not be past!';
export const INVALID_SLOT_DAY = `Invalid value for slot day! Slot day should be one of ${SLOT_DAYS_LIST.join(
  ', '
)}.`;
export const INVALID_SLOT_TIME = `Invalid time format! Please correct the slot time value. The correct format is HH:MM AM/PM`;
export const FROM_DATE_CAN_NOT_BE_AFTER_TO_DATE = 'Form date can not be after To date!';
export const REQUIRED_SCHEDULE_MIN_DAYS =
  'The minimum scheduled days should be more than duration of the service!';
export const SCHEDULE_SLOT_CONFLICT =
  'The time slot you are trying to select is overlapping with other time slots you have chosen!';
export const SCHEDULE_SLOT_CONFLICT_SUFFIX = 'Conflict with <<service>> on <<day>> at <<slot>>.';
export const SCHEDULE_DATE_OVERLAP =
  'You cannot add a schedule! The date range of the proposed schedule overlaps with existing schedules.';
export const SCHEDULE_ALREADY_EXIST = 'Schedule is already exist for the given service.';
export const UNABLE_TO_CREATE_TRAINER_SCHEDULE =
  'Unknown error occured! Not able to add trainer schedule.';
export const ALREADY_GOT_BOOKING =
  'The schedule cannot be <<action>> as bookings for the service has already been confirmed!';
export const TIMESLOT_OUT_OF_DURATION_RANGE = `The minimum duration required to fulfill this service is typically <<days>> days. However, the date range you've chosen is shorter than service timeframe.`;
export const PAYMENT_ALREADY_CAPTURED = `The payment for the specified order ID has already been captured.`;
export const ENTRY_CREATE_FAIL = 'Failed to create <<name>>!';
export const INVALID_BOOKING_STATUS = 'Invalid booking status!';
export const INVALID_DATE_TYPE = 'Invalid date type!';
export const UNABLE_TO_CANCEL_BOOKING =
  'We cannot cancel the booking now as the cancellation deadline has already!';
export const UNABLE_TO_REFUND_AS_PAYMENT_NOT_CAPTURE =
  'Unable to process the refund because payment has not been captured for this booking order!';
export const BOOKING_ALREADY_CANCELLED =
  'The booking has already been cancelled! it cannot be cancelled again.';
export const SERVICE_IS_NOT_PUBLISHED = 'The service has not been published yet!';
export const RANDOM_THEME = 'Random Theme Selected';
export const PROCESS_ALREADY_RUNNING =
  'The trainer and session allocation process is already underway.';
export const ET_MUST_BE = 'et must be either booking,library_content,subscription or event';
export const TT_MUST_BE = 'tt must be either C (Credit) or D (Debit)';
export const TS_MUST_BE =
  'ts must be either 1 (Initiated) ,2 (Captured), 3 (Refunded) or 4 (Failed)';

export const FROM_DATE_LESS = `fromDate should be less than or equal to today's date`;
export const TO_DATE_LESS = `toDate should be less than or equal to today's date`;
export const FROM_DATE_GREATER = `fromDate cannot be greater than toDate`;
export const NO_BOOKING_FOR_PROCESS = `No bookings available for processing right now.`;
export const DUPLICATE_BOOKING = `The service has already been booked for this time slot. You cannot make another booking for the same slot.`;
export const BOOKING_OVERLAPPING_WITH_OTHER_BOOKINGS = `Wait a moment! It appears that there is already a booking for the selected time slot. Would you like to proceed with this booking?`;
export const SLOT_CAPACITY_REACHED = `Apologies, but it seems this slot has reached its maximum capacity. Please select another time slot`;

export const USER_REGISTRATION_EMAIL_SUBJECT =
  'V Prosper - Welcome aboard! Your sign-up is complete 🎉';
export const USER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT =
  'V Prosper - You have subscribed to <<event_name>>';
export const BOOKING_CONFIRMATION_EMAIL_SUBJECT =
  'V Prosper - Your booking for <<service_title>> has been confirmed';
export const BOOKING_REMINDER_EMAIL_SUBJECT =
  'V Prosper - Heres a reminder on your booking of  <<service_title>>';
export const BOOKING_CANCELLATION_EMAIL_SUBJECT =
  'V Prosper - Your booking  for <<service_title>> has been caneclled.';
export const LIBRARY_ITEM_SUBSCRIPTION_EMAIL_SUBJECT =
  'V Prosper - You have subscribed to <<content_name>>';
export const SUBSCRIPTION_PACKAGE_EMAIL_SUBJECT =
  'V Prosper - You have subscribed to <<package_title>>';
//trainer email subjects
export const APPLICATION_SUBMISSION_EMAIL_SUBJECT =
  'V Prosper - You have successfully applied as a trainer.';
export const APPLICATION_CHANGE_REQUEST_EMAIL_SUBJECT =
  'V Prosper - Hi <<username>> , Please review the requested changes below.';
export const APPLICATION_APPROVAL_EMAIL_SUBJECT =
  'V Prosper - Congratulations🎊 your request has been approved';
export const APPLICATION_PARTIAL_APPROVAL_EMAIL_SUBJECT =
  'V Prosper - Important Update: Your Request Has Been Partially Approved';
export const APPLICATION_REJECTION_EMAIL_SUBJECT =
  'V Prosper - Sorry, your request has been rejected.';
export const TRAINER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT =
  'V Prosper - You have subscribed to <<event_name>>';
export const TRAINER_SESSION_ASSIGNMENT_EMAIL_SUBJECT =
  'V Prosper - You have been assigned a new session - [<<service_title>>]';
export const TRAINER_SESSION_REMINDER_EMAIL_SUBJECT =
  'V Prosper - This is a remider for your session of <<service_title>>';
export const PAYMENT_CREDIT_EMAIL_SUBJECT = 'V Prosper - Payment has been credited to your account';
// INQIRY
export const INQUIRY_CREATED =
  'Thank you for your inquiry at V Prosper, we will get back to you soon.';
export const SEND_INQUIRY_EMAIL_NOTIFICATION_TO_SENDER =
  'V Prosper - Hi <<first_name>> <<last_name>>,  Your inquiry has been closed.';
export const SEND_INQUIRY_NOTIFICATION_TO_ADMIN =
  'V Prosper - <<first_name>> <<last_name>> has an inquiry for you.';
export const INQUIRY_ALREADY_EXIST =
  'You have a pending inquiry. You will be able to add once your inquiry is answered.';
// ADMIN
export const TRAINER_APPLICATION_SUBMISSION_EMAIL_SUBJECT =
  'V Prosper - <<trainer_name>> has applied as a trainer';
export const TRAINER_APPLICATION_RESUBMISSION_EMAIL_SUBJECT =
  'V Prosper - <<trainer_name>> has re-submmited as a trainer';
export const JOB_MONITOR_EMAIL_SUBJECT = 'V Prosper - error occured while running a job.';
export const ADMIN_OTP_EMAIL_SUBJECT = 'V Prosper - Login OTP';
export const TOPICS_MARK_AS_COMPLETED = `Topic's marked as completed.`;
export const API_RATE_LIMIT_REACHED = 'You have exceeded api request limit for today!';
export const SELF_SCHEDULE_SERVICE_BOOKING_ERROR_MESSAGE = `Apologies, but you're unable to book a slot for the service you offer!`;
export const SESSION_ALREADY_START = `The session has already starts.`;
export const SESSION_NOT_STARTED = `You can not end the session because it has not started yet.`;
export const SESSION_ALREADY_END = `The session has already end.`;
export const ONLY_OFFLINE_SESSION_CAN_START = `You can not start this session as it is not offline. Only offline sessions can be started.`;
export const TRAINER_NOT_AVAILABLE_FOR_ASSIGNMENT = `There are currently no trainers available for booking services.`;

export const EVENT_REGISTRATION_EMAIL_PHONE_REQUIRED =
  'Email address or mobile number is required for the event registration!';
export const INVALID_REPORT_ID = 'Invalid report id!';
export const NO_DEVICE_TOKEN = 'No device tokens provided!';
export const SUBSCRIPTION_PACKAGE_EXPRIRATION = 'Subscription package expiration';
export const EVENT_REMINDER = 'Upcoming event:';
export const SESSION_REMINDER = 'Upcoming session:';
export const SESSION_ABOUT_TO_START = 'Your session is about to start!';
export const EVENT_ABOUT_TO_START = 'Your event is about to start!';
export const EVENT_REMINDER_MESSAGE =
  'Get ready for an unforgettable experience. Your event will start in <<hours>> hour';
export const SESSION_REMINDER_MESSAGE = 'Get ready. Your session will start in <<hours>> hour';
export const SESSION_REMINDER_MINUTES = 'Get ready. Your session will start in <<minutes>> minutes';
export const EVENT_REMINDER_MINUTES = 'Get ready. Your event will start in <<minutes>> minutes';
export const MAX_POST_LIMIT_REACHED = 'Maximum monthly post limit reached.';
export const MAX_POST_LIMIT_CONFIG = 'Maximum Post limit config.';
export const INVALID_TYPE = 'Invalid type';
export const INVALID_VALUE = 'Invalid value!';
export const SUCCESSFULLY_UPLOAD = 'Successfully uploaded';
export const DECRYPTION_FAIL = 'Decryption failed. Invalid file path.';
export const NUMBER_PARSING_ERROR = 'The value provided cannot be converted to a number';
export const UNAUTHORIZED_SOURCE_MESSAGE = 'Requests from unauthorized sources are not allowed!';
export const YOUR_ACCOUNT_DELETED = 'Your Accont has been deleted';
export const SUBSCRIBE_NEWS_LATTER_SUCCESS = 'You have subscribed to the V Prosper Newsletter';
export const ALREADY_SUBSCRIBE_NEWS_LATTER =
  'You have already subscribed to the V Prosper Newsletter!';

export const APPLICATION_SUBMISSION_MESSAGE =
  'Thank you for applying as a Wellness Warrior. We appreciate the time and effort you put into completing the application process. Our team will review your application and reach out to you with further instructions or updates asap.';
export const APPLICATION_CHANGE_REQUEST_NOTIFICATION_SUBJECT =
  'V Prosper - Hi <<username>> , Please review the requested changes sent to your email.';
export const APPLICATION_APPROVAL_MESSAGE =
  'We are excited to have you join our team. Thank you for your interest and dedication. We look forward to working with you and achieving great success together.';
export const APPLICATION_NOTIF_REVIEW_IN_PROGRESS_TITLE = 'Application is under review';
export const APPLICATION_NOTIF_REVIEW_IN_PROGRESS_MESSAGE =
  'Your application is now under review. Our team is diligently assessing your application and will notify you once a decision has been made.';
export const APPLICATION_NOTIF_INTERVIEW_SCHEDULE_TITLE = 'Interview Scheduled';
export const APPLICATION_NOTIF_INTERVIEW_SCHEDULE_MESSAGE =
  'We are pleased to inform you that your interview has been scheduled.  Make sure to prepare thoroughly and bring any necessary documents.';
export const APPLICATION_NOTIF_HOLD_TITLE = 'Application On Hold';
export const APPLICATION_NOTIF_HOLD_MESSAGE =
  'After careful consideration, we have placed your application on hold as we continue our review process. Rest assured, we will keep you informed of any developments';
export const APPLICATION_NOTIF_LOCK_TITLE = 'Application Has Been Locked';
export const APPLICATION_NOTIF_LOCK_MESSAGE =
  'The limit for generating key codes has been exceeded, prompting your application to be locked. Kindly reach out to our team for further guidance.';
export const ACTIVE_INACTIVE_MESSAGE = '<<entity>> has been <<status>> successfully';
export const TRAINER_SKILLS_APPROVE = 'Trainer skills approved successfully';
export const PAYMENT_DUE_AMOUNT_NOT_MATCH = 'The payment due amount does not match!';
export const CAN_NOT_DELETE_ACCOUNT =
  'We’re sorry, but you cannot delete your account at this moment because you have some sessions that are not yet completed.';
export const PAYOUT_INITIATED_ADMIN_SUBJECT = 'V Prosper - Payout Process Initiation';
export const PAYOUT_Initialization_Failed_ADMIN_SUBJECT =
  'V Prosper - Payout Process Initialization Failed';
export const PAYOUT_PROCESSED_ADMIN_SUBJECT = 'V Prosper - Payout Process Completed';
export const PAYOUT_REVERSED_ADMIN_SUBJECT = 'V Prosper - Payout Process Failed';
export const PAYOUT_PROCESSED_TRAINER_SUBJECT = 'V Prosper - Account Credit';
export const SMS_LOW_BALANCE_REMINDER = 'V Prosper - Your SMS account balance is low!';
export const INVALID_PAYMENT_STATUS = 'Invalid payment status!';
export const APPLICATION_ID_PREFIX = 'VPA';
export const USERS_PREFIX = 'U';
export const TRAINER_PREFIX = 'T';
export const ADMIN_PREFIX = 'A';
export const SERVICE_HAS_BOOKING =
  'This service has existing bookings, so it cannot be updated at this time!';
export const SERVICE_HAS_SESSION =
  'This service has existing sessions, so it cannot be updated at this time!';
export const PAYMENT_TIME_LIMIT_EXCEEDED = 'Payment Time Limit Exceeded';
export const USER_DELETE_THEIR_ACCOUNT = 'User account has been deleted!';
export const ITEM_HAS_EXISTS_SUBSCRIPTION = `Wait a moment! It appears that a subscription for this item already exists. Would you like to proceed with the <<process>>?`;
export const DUPLICATE_TITLE = `Duplicate Title!`;
export const PAYOUT_SUCCESS = `Payment request submitted successfully.`;
export const CAN_NOT_MODIFY_STATUS = `You can't modify the status once it has been changed to 'Discontinued'.`;
export const RESTORE_MESSAGE =
  '<<names>> have the same name, so they are not restored. Do you still want to restore other data?';
export const PARENT_INACTIVE_MESSAGE =
  'The content cannot be activated because the parent directory is inactive.';
export const NOT_CREATE_CHILD_IN_DISCONTINUED_DIRECTORY =
  'The parent directory is discontinued, so creating items within it is not permitted.';
export const PARENT_DRAFT_MESSAGE =
  'The content cannot be published because the parent directory is draft.';
export const CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE =
  'The content cannot be modified because the parent directory is deleted.';
export const MEETING_LINK_EXPIRY_EMAIL_SUBJECT =
  'V Prosper -Your meeting link will be expire in <<days>> days';
export const MEETING_LINK_EXPIRY_REMINDER = 'V Prosper -Meeting link expiry soon';
export const MEETING_LINK_EXPIRY_DATE = 'V Prosper -Your meeting link is expiring on <<date>>';
export const MEETING_LINK_EXPIRED = 'V Prosper -Your meeting link has expired';
export const MEETING_LINK_EXPIRING_TODAY = 'V Prosper -Your meeting link is expiring today';
export const MEETING_LINK_EXPIRING_ONE_DAY =
  'V Prosper -Your meeting link is about to expire in 1 day';
export const NOT_CREATE_DISCONTINUED = 'You cannot create a discontinued item';
export const PARENT_CHILD_BOTH_HAS_TO_DRAFT = `Because the parent directory is in 'Draft' status, creating items within it with a status other than 'Draft' is not permitted.`;
export const EXPIRED = 'expired';
export const EXPIRING = 'expiring';
export const MAXIMUM_LIMIT_EXCEEDED = 'Maximum limit exceeded for free service booking!';
export const INVALID_ADDRES_ZIPCODE = 'Invalid address or zipcode!';

export const notFoundMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_NOT_FOUND, [['field', name]]);
};

export const duplicateMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_ALREADY_EXISTS, [['field', name]]);
};

export const createMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_CREATE_SUCCESS, [['field', name]]);
};

export const deleteMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_DELETED_SUCCESS, [['field', name]]);
};

export const restoredMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_RESTORED_SUCCESS, [['field', name]]);
};

export const failDeleteMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_DELETED_FAIL, [['field', name]]);
};

export const updateMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_UPDATED_SUCCESS, [['field', name]]);
};

export const failUpdatedMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_UPDATED_FAIL, [['field', name]]);
};

export const RequireMessage = (name: string) => {
  return prepareMessageFromParams(FIELD_REQUIRE, [['field', name]]);
};

export const WrongUserSelected = (name: string, user_type: string) => {
  return prepareMessageFromParams(FIELD_REQUIRE, [
    ['field', name],
    ['user_type', user_type],
  ]);
};

export const failCreateMessage = (name: string) => {
  return prepareMessageFromParams(ENTRY_CREATE_FAIL, [['name', name]]);
};

export const activeInactiveMessage = (entity: string, isActivated: boolean) => {
  return prepareMessageFromParams(ACTIVE_INACTIVE_MESSAGE, [
    ['entity', entity],
    ['status', isActivated ? 'activated' : 'inactivated'],
  ]);
};

export const itemHasExistsSubscription = (process: string) => {
  return prepareMessageFromParams(ITEM_HAS_EXISTS_SUBSCRIPTION, [['process', process]]);
};
