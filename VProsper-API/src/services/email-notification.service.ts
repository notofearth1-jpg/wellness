import { CONTACT_US_URL, MAIL_TEMPLATE_PATH } from './../config/env.var';
import EmailHelper from '../helpers/email-helper';
import {
  ADMIN_OTP_EMAIL_SUBJECT,
  APPLICATION_APPROVAL_EMAIL_SUBJECT,
  APPLICATION_CHANGE_REQUEST_EMAIL_SUBJECT,
  APPLICATION_PARTIAL_APPROVAL_EMAIL_SUBJECT,
  APPLICATION_REJECTION_EMAIL_SUBJECT,
  APPLICATION_SUBMISSION_EMAIL_SUBJECT,
  BOOKING_CANCELLATION_EMAIL_SUBJECT,
  BOOKING_CONFIRMATION_EMAIL_SUBJECT,
  BOOKING_REMINDER_EMAIL_SUBJECT,
  JOB_MONITOR_EMAIL_SUBJECT,
  LIBRARY_ITEM_SUBSCRIPTION_EMAIL_SUBJECT,
  MEETING_LINK_EXPIRED,
  MEETING_LINK_EXPIRING_ONE_DAY,
  MEETING_LINK_EXPIRING_TODAY,
  MEETING_LINK_EXPIRY_EMAIL_SUBJECT,
  PAYMENT_CREDIT_EMAIL_SUBJECT,
  PAYOUT_Initialization_Failed_ADMIN_SUBJECT,
  PAYOUT_INITIATED_ADMIN_SUBJECT,
  PAYOUT_PROCESSED_ADMIN_SUBJECT,
  PAYOUT_PROCESSED_TRAINER_SUBJECT,
  PAYOUT_REVERSED_ADMIN_SUBJECT,
  SEND_INQUIRY_EMAIL_NOTIFICATION_TO_SENDER,
  SEND_INQUIRY_NOTIFICATION_TO_ADMIN,
  SMS_LOW_BALANCE_REMINDER,
  SUBSCRIPTION_PACKAGE_EMAIL_SUBJECT,
  TRAINER_APPLICATION_RESUBMISSION_EMAIL_SUBJECT,
  TRAINER_APPLICATION_SUBMISSION_EMAIL_SUBJECT,
  TRAINER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT,
  TRAINER_SESSION_ASSIGNMENT_EMAIL_SUBJECT,
  TRAINER_SESSION_REMINDER_EMAIL_SUBJECT,
  USER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT,
  USER_REGISTRATION_EMAIL_SUBJECT,
} from '../utils/app-messages';
import { getLocalDate, prepareMessageFromParams } from '../utils/shared-functions';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import { saveServerLogs } from '../helpers/log.hepler';
const ejs = require('ejs');
const fs = require('fs');
const path = require('path');
// USER REGISTRAION EMAILTEMPLATES
interface ISendRegistration {
  user_name: string;
}
interface IStartEndDateTime {
  schedule_start_date?: string;
  schedule_end_date?: string;
  schedule_start_time?: string;
  schedule_end_time?: string;
}
interface IEventSubscription extends IStartEndDateTime {
  event_name: string;
  username: string | null;
  total_amount?: number;
  venue?: string;
}
interface IBookingReminder extends IStartEndDateTime {
  username: string;
  booking_number: string | null;
  service_title: string;
}
interface IBookingCancellation {
  username: string;
  service_title: string;
  refund_amount: number;
}
interface ILibraryItemSubscription {
  username: string;
  content_name: string;
  price: number;
}
interface ISubscriptionPackage {
  username: string;
  package_title: string;
  price: number;
  expiry_date?: string;
}

export interface IBookingConfirmation extends IEventSubscription {
  service_title: string;
  booking_number: string;
}

interface IInqiryEmailToSender {
  first_name: string;
  last_name: string;
  inquiry_subject?: string;
  message_content?: string;
}
export interface IDocumentRejection {
  document_type: string;
  rejection_reason: string;
}

interface IApplicationChangeRequest {
  username: string;
  note: string;
  document_rejection?: IDocumentRejection[];
}

interface IApplicationApproval {
  username: string;
}
interface ITrainerEventSubscription extends IEventSubscription {
  //empty for now
}
interface ITrainerSessionAssignment extends IStartEndDateTime {
  trainer_name: string;
  service_title: string;
}
interface ITrainerPaymentCredit {
  trainer_name: string;
  credited_amount: number;
}
interface ITrainerApplicationSubmission {
  trainer_name: string;
  is_marketing_partner?: string;
  skills?: string;
}
interface IJobMonitor extends IStartEndDateTime {
  job_title: string;
  error?: string;
}

interface ITrainerMeetingLinkExpiry {
  trainer_name: string;
  meeting_link: string;
  expiry_date: string;
  expiry_status: string;
  expireDays: number;
}

interface IAdminOTP {
  otp: string;
}

interface IPayoutInitiatedAdmin {
  member_list: string;
}

interface IPayoutInitializationFailedAdmin {
  member_list: string;
}

interface IPayoutProcessed {
  member_name: string;
  from_date: string;
  to_date: string;
  amount: string;
}

interface IPayoutReversed {
  member_name: string;
  from_date: string;
  to_date: string;
  amount: string;
  failure_reason: string;
  status: string;
}

interface IRemainingBalance {
  remaining_balance: string;
}

export const sendRegistrationEmail = async (
  contentToReplace: ISendRegistration,
  emailTo: string
) => {
  await prepareAndSendEmail(
    'user_registration',
    USER_REGISTRATION_EMAIL_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const eventSubscriptionEmail = async (
  contentToReplace: IEventSubscription,
  emailTo: string
) => {
  prepareAndSendEmail(
    'event_subscription',
    prepareMessageFromParams(USER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT, [
      ['event_name', contentToReplace.event_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const bookingConfirmationEmail = async (
  contentToReplace: IBookingConfirmation,
  emailTo: string
) => {
  prepareAndSendEmail(
    'booking_confirmation',
    prepareMessageFromParams(BOOKING_CONFIRMATION_EMAIL_SUBJECT, [
      ['service_title', contentToReplace.service_title],
    ]),
    contentToReplace,
    emailTo
  );
};

export const bookingReminderEmail = async (contentToReplace: IBookingReminder, emailTo: string) => {
  try {
    prepareAndSendEmail(
      'booking_reminder',
      prepareMessageFromParams(BOOKING_REMINDER_EMAIL_SUBJECT, [
        ['service_title', contentToReplace.service_title],
      ]),
      contentToReplace,
      emailTo
    );
  } catch (e: any) {
    throw e;
  }
};

export const bookingCancellationEmail = async (
  contentToReplace: IBookingCancellation,
  emailTo: string
) => {
  prepareAndSendEmail(
    'booking_cancellation',
    prepareMessageFromParams(BOOKING_CANCELLATION_EMAIL_SUBJECT, [
      ['service_title', contentToReplace.service_title],
    ]),
    contentToReplace,
    emailTo
  );
};

export const libraryItemSubscriptionEmail = async (
  contentToReplace: ILibraryItemSubscription,
  emailTo: string
) => {
  prepareAndSendEmail(
    'library_item_subscription',
    prepareMessageFromParams(LIBRARY_ITEM_SUBSCRIPTION_EMAIL_SUBJECT, [
      ['content_name', contentToReplace.content_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const subscriptionPackageEmail = async (
  contentToReplace: ISubscriptionPackage,
  emailTo: string
) => {
  prepareAndSendEmail(
    'subscription_package',
    prepareMessageFromParams(SUBSCRIPTION_PACKAGE_EMAIL_SUBJECT, [
      ['package_title', contentToReplace.package_title],
    ]),
    contentToReplace,
    emailTo
  );
};
//INQUIRY EMAILS

export const sendInquiryEmailNotificationToSenderEmail = async (
  contentToReplace: IInqiryEmailToSender,
  emailTo: string
) => {
  prepareAndSendEmail(
    'send_inquiry_to_sender_email',
    prepareMessageFromParams(SEND_INQUIRY_EMAIL_NOTIFICATION_TO_SENDER, [
      ['first_name', contentToReplace.first_name],
      ['last_name', contentToReplace.last_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const sendInquiryNotificationToAdminEmail = async (
  contentToReplace: IInqiryEmailToSender,
  emailTo: string
) => {
  prepareAndSendEmail(
    'send_inqiry_notification_to_admin',
    prepareMessageFromParams(SEND_INQUIRY_NOTIFICATION_TO_ADMIN, [
      ['first_name', contentToReplace.first_name],
      ['last_name', contentToReplace.last_name],
    ]),
    contentToReplace,
    emailTo
  );
};

// TRAINER EMAIL TEMPLATES

export const applicationSubmissionEmail = async (
  contentToReplace: ISendRegistration,
  emailTo: string
) => {
  prepareAndSendEmail(
    'application_submission',
    APPLICATION_SUBMISSION_EMAIL_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const applicationChangeRequestEmail = async (
  contentToReplace: IApplicationChangeRequest,
  emailTo: string
) => {
  try {
    prepareAndSendEmail(
      'application_change_request',
      prepareMessageFromParams(APPLICATION_CHANGE_REQUEST_EMAIL_SUBJECT, [
        ['username', contentToReplace.username],
      ]),
      contentToReplace,
      emailTo
    );
  } catch (e: any) {
    throw e;
  }
};

export const applicationPartiallyApprovalEmail = async (
  contentToReplace: IApplicationApproval,
  emailTo: string
) => {
  prepareAndSendEmail(
    'application_approval',
    APPLICATION_PARTIAL_APPROVAL_EMAIL_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const applicationApprovalEmail = async (
  contentToReplace: IApplicationApproval,
  emailTo: string
) => {
  prepareAndSendEmail(
    'application_approval', // this key will change after disscuss with amit sir
    APPLICATION_APPROVAL_EMAIL_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const applicationRejectionEmail = async (
  contentToReplace: IApplicationApproval,
  emailTo: string
) => {
  prepareAndSendEmail(
    'application_rejection',
    APPLICATION_REJECTION_EMAIL_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const trainerEventSubscriptionEmail = async (
  contentToReplace: ITrainerEventSubscription,
  emailTo: string
) => {
  prepareAndSendEmail(
    'user_registration',
    prepareMessageFromParams(TRAINER_EVENT_SUBSCRIPTION_EMAIL_SUBJECT, [
      ['event_name', contentToReplace.event_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const trainerSessionAssignmentEmail = async (
  contentToReplace: ITrainerSessionAssignment,
  emailTo: string
) => {
  prepareAndSendEmail(
    'trainer_session_assignment',
    prepareMessageFromParams(TRAINER_SESSION_ASSIGNMENT_EMAIL_SUBJECT, [
      ['service_title', contentToReplace.service_title],
    ]),
    contentToReplace,
    emailTo
  );
};

export const trainerSessionReminderEmail = async (
  contentToReplace: ITrainerSessionAssignment,
  emailTo: string
) => {
  prepareAndSendEmail(
    'trainer_session_reminder',
    prepareMessageFromParams(TRAINER_SESSION_REMINDER_EMAIL_SUBJECT, [
      ['service_title', contentToReplace.service_title],
    ]),
    contentToReplace,
    emailTo
  );
};

export const trainerMeetingLinkExpiryReminderEmail = async (
  contentToReplace: ITrainerMeetingLinkExpiry,
  emailTo: string
) => {
  let emailSubject = '';

  if (contentToReplace.expireDays < 0) {
    emailSubject = MEETING_LINK_EXPIRED;
  } else if (contentToReplace.expireDays === 0) {
    emailSubject = MEETING_LINK_EXPIRING_TODAY;
  } else if (contentToReplace.expireDays === 1) {
    emailSubject = MEETING_LINK_EXPIRING_ONE_DAY;
  } else {
    emailSubject = prepareMessageFromParams(MEETING_LINK_EXPIRY_EMAIL_SUBJECT, [
      ['days', contentToReplace.expireDays.toString()],
    ]);
  }

  prepareAndSendEmail('meeting_link_expiry', emailSubject, contentToReplace, emailTo);
};

export const paymentCreditEmail = async (
  contentToReplace: ITrainerPaymentCredit,
  emailTo: string
) => {
  prepareAndSendEmail('payment_credit', PAYMENT_CREDIT_EMAIL_SUBJECT, contentToReplace, emailTo);
};

// ADMINISTRATION EMAIL TEMPLATES

export const trainerApplicationSubmissionEmail = async (
  contentToReplace: ITrainerApplicationSubmission,
  emailTo: string
) => {
  prepareAndSendEmail(
    'trainer_application_submission',
    prepareMessageFromParams(TRAINER_APPLICATION_SUBMISSION_EMAIL_SUBJECT, [
      ['trainer_name', contentToReplace.trainer_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const trainerApplicationReSubmissionEmail = async (
  contentToReplace: ITrainerApplicationSubmission,
  emailTo: string
) => {
  prepareAndSendEmail(
    'trainer_application_resubmission',
    prepareMessageFromParams(TRAINER_APPLICATION_RESUBMISSION_EMAIL_SUBJECT, [
      ['trainer_name', contentToReplace.trainer_name],
    ]),
    contentToReplace,
    emailTo
  );
};

export const sendAdminLoginOTPEmail = async (contentToReplace: IAdminOTP, emailTo: string) => {
  await prepareAndSendEmail('admin_login_otp', ADMIN_OTP_EMAIL_SUBJECT, contentToReplace, emailTo);
};

export const jobMonitorcEmail = async (contentToReplace: IJobMonitor, emailTo: string) => {
  prepareAndSendEmail('job_monitor', JOB_MONITOR_EMAIL_SUBJECT, contentToReplace, emailTo);
};

export const payoutInitiatedAdminEmail = async (
  contentToReplace: IPayoutInitiatedAdmin,
  emailTo: string
) => {
  prepareAndSendEmail(
    'payout_initiated_admin',
    PAYOUT_INITIATED_ADMIN_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const payoutInitializationFailedAdminEmail = async (
  contentToReplace: IPayoutInitializationFailedAdmin,
  emailTo: string
) => {
  prepareAndSendEmail(
    'payout_initialization_failed_admin',
    PAYOUT_Initialization_Failed_ADMIN_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const payoutProcessedAdminEmail = async (
  contentToReplace: IPayoutProcessed,
  emailTo: string
) => {
  prepareAndSendEmail(
    'payout_processed_admin',
    PAYOUT_PROCESSED_ADMIN_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const payoutProcessedTrainerEmail = async (
  contentToReplace: IPayoutProcessed,
  emailTo: string
) => {
  prepareAndSendEmail(
    'payout_processed_trainer',
    PAYOUT_PROCESSED_TRAINER_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const payoutReversedAdminEmail = async (
  contentToReplace: IPayoutReversed,
  emailTo: string
) => {
  prepareAndSendEmail(
    'payout_reversed_admin',
    PAYOUT_REVERSED_ADMIN_SUBJECT,
    contentToReplace,
    emailTo
  );
};

export const smsRemainingBalanceEmail = async (
  contentToReplace: IRemainingBalance,
  emailTo: string
) => {
  prepareAndSendEmail(
    'sms_low_balance_notification_template',
    SMS_LOW_BALANCE_REMINDER,
    contentToReplace,
    emailTo
  );
};

export const getEmailTemplate = async (config_key: string) => {
  const emailValue = await getSystemConfigurationValueByKey(config_key);
  const templatePath = MAIL_TEMPLATE_PATH
    ? MAIL_TEMPLATE_PATH.toString()
    : path.join(__dirname, '..', '..', '..', 'src', 'templates', 'emailMasterTemplate.ejs');
  const template = fs.readFileSync(templatePath, 'utf-8');
  const emailTemplate = ejs.render(template, { mail_body: emailValue?.dataValues.config_value });
  return emailTemplate;
};

export const prepareAndSendEmail = async (
  templateKey: string,
  mailSubject: string,
  contentToReplace: any,
  emailTo: string
) => {
  try {
    const getTemplate = await getEmailTemplate(templateKey);
    const mailInfo = {
      emailTemplate: getTemplate,
      subject: mailSubject,
      contentToReplace: { ...contentToReplace, contact_us_link: CONTACT_US_URL },
      emailTo: emailTo,
    };

    const objMail = new EmailHelper();
    await objMail.prepareEmail(mailInfo);
    await objMail.sendMail();
  } catch (e: any) {
    saveServerLogs({
      requestTime: getLocalDate(),
      url: 'root',
      action: 'send-email',
      body: templateKey + '|' + mailSubject + '|' + contentToReplace + '|' + emailTo,
      responseTime: getLocalDate(),
      response: e.code + '|' + e.message,
    });
    // Causing server down issue. So not throwing issue
    // throw e;
  }
};
