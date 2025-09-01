export enum USER_TYPE {
  administrator = 1,
}

export enum STATIC_ROLE {
  SuperAdmin = 1,
  Customer = 2,
  Trainer = 3,
}

export enum USER_INFO_TYPE {
  Alternate = 'alternate',
  Address = 'address',
  Gender = 'gender',
  Dob = 'dob',
  HealthQuestionnaire = 'health_questionnaire',
  Category = 'category',
  Languages = 'languages',
  FullName = 'full_name',
  Email = 'email',
  BloodGroup = 'blood_group',
  Profile = 'profile',
  TrainerInfo = 'trainerInfo',
}

export enum QUESTIONNAIRE_TYPE {
  Health = 1,
  TrainerHealth = 2,
}

export enum HTTP_METHOD {
  Get = 1,
  Post = 2,
  Put = 3,
  Delete = 4,
}

export enum APPLICATION_STATUS {
  Draft = 1,
  SubmittedForReview = 2,
  ReviewInProgress = 3,
  ChangeRequested = 4,
  ScheduledInterview = 5,
  Hold = 6,
  Rejected = 7,
  Approved = 8,
  Archive = 9,
  Locked = 10,
  PartialApproved = 11,
}

export enum IDENTIFY_PROOF {
  PanCard = 1,
  AadhaarCard = 2,
  ElectionCard = 3,
  DrivingLicence = 4,
}

export enum ADDRESS_PROOF {
  AadhaarCard = 1,
  ElectionCard = 2,
}

export enum SYSTEM_CONFIGURATION_KEYS {
  ApplicationResubmitDays = 'application_resubmit_days',
  KeycodeRefreshLimit = 'keycode_refresh_limit',
  KeycodeExpiryMinutes = 'keycode_expiry_minutes',
  RevenueSplitPercentage = 'revenue_split_percentage',
  PaymentTransactionChargeApplicable = 'payment_transaction_charge_applicable',
  PaymentTransactionCharge = 'payment_transaction_charge',
  AboutVp = 'about_vp',
  PrivacyPolicy = 'privacy_policy',
  TermsOfService = 'terms_of_service',
  InvoiceNumberPrefix = 'invoice_number_prefix',
  CancellationCutoffHours = 'cancellation_cutoff_hours',
  SessionBuffer = 'session_buffer',
  SessionMax = 'session_max',
  TrainerAssignmentCutoffHours = 'trainer_assignment_cutoff_hours',
  VPContactNumber = 'vp_contact_number',
  VPEmailAddress = 'vp_email_address',
  VPAddress = 'vp_address',
  ReminderSubscriptionPackageExpiry = 'reminder_subscription_package_expiry',
  ReminderBookingEventExpiry = 'reminder_booking_event_start',
  ReminderEventAndSession = 'notify_event_session_prior_hours',
  TrainerMonthlyPostLimit = 'trainer_monthly_post_limit',
  BookingWindowDays = 'booking_window_days',
  SmsLowBalanceNotification = 'sms_low_balance_notification',
  PaymentTimeLimit = 'payment_time_limit',
  Cgst = 'cgst',
  Sgst = 'sgst',
  Igst = 'igst',
}

export enum REVIEW_SECTION {
  IdentityProof = 1,
  AddressProof = 2,
  IdentityVerification = 3,
}

export enum REVIEW_SECTION_STATUS {
  Approved = 1,
  Rejected = 2,
}

export enum SERVICE_FOR_GENDER {
  Male = 'M',
  Female = 'F',
  Both = 'B',
}

export enum GENDER_IDENTITY_ID {
  Male = 1,
  Female = 2,
}

export enum SLOT_DAYS {
  Mon = 'Mon',
  Tue = 'Tue',
  Wed = 'Wed',
  Thu = 'Thu',
  Fri = 'Fri',
  Sat = 'Sat',
  Sun = 'Sun',
}

export enum INTERVAL_UNIT_CONFIG_VALUE {
  Hours = 'H',
  Months = 'M',
  Weeks = 'W',
  Days = 'D',
}

export enum DATE_DIFFERENCE_IN {
  Minutes = 'MN',
  Hours = 'H',
  Days = 'D',
  Months = 'MM',
}

export enum PAYMENT_ENTITY_TYPE_ENUM {
  Booking = 'booking',
  LibraryContent = 'library_content',
  Subscription = 'subscription',
  Event = 'event',
  LibraryDirectory = 'library_directory',
}

export enum PAYMENT_ENTITY_TYPE_LABEL_ENUM {
  Booking = 'Booking',
  LibraryContent = 'Library Content',
  Subscription = 'Subscription Package',
  Event = 'Event Register',
  LibraryDirectory = 'Library Directory',
}

export enum AGE_RESULT_TYPE {
  Minutes = 1,
  Hours = 2,
  Days = 3,
  Months = 4,
  Years = 5,
}

export enum ENTITY_TYPE {
  SubscriptionPackages = 2,
  LibraryDirectory = 3,
  LibraryContent = 4,
  Event = 5,
}

export enum ENTITY_TYPE_LABEL {
  SubscriptionPackages = 'Subscription Package',
  LibraryDirectory = 'Library Directory',
  LibraryContent = 'Library Content',
  Event = 'Event',
}

export enum BOOKING_STATUS {
  AwaitingConfirmation = 1,
  BookingConfirmed = 2,
  Cancelled = 3,
  Failed = 4,
}

export enum BOOKING_STATUS_LABEL {
  AwaitingConfirmation = 'Awaiting Confirmation',
  BookingConfirmed = 'Booking Confirmed',
  Cancelled = 'Cancelled',
  Failed = 'Failed',
}

export enum SUBSCRIPTION_STATUS {
  AwaitingConfirmation = 1,
  SubscriptionConfirmed = 2,
  Failed = 3,
}

export enum PAYMENT_TRANSACTION_TYPE {
  Credit = 'C',
  Debit = 'D',
}

export enum PAYMENT_TRANSACTION_TYPE_LABEL {
  Credit = 'Credit',
  Debit = 'Debit',
}

export enum APP_CONTENT_TYPE {
  AboutVp = 1,
  PrivacyPolicy = 2,
  TermsOfService = 3,
  VPContact = 4,
}

export enum BOOKING_DATE_TYPE {
  ScheduleDate = 1,
  BookingDate = 2,
}

export enum BOOKING_REFUND_STATUS {
  RefundInitiated = 1,
  Refunded = 2,
  Failed = 3,
}

// In zoom meet type we have normal, schedule ,recurring ... meetings
export enum ZOOM_MEETING_TYPE {
  Schedule = 2,
}

// TODO add desc for event, subscription, library content
export enum PAYMENT_DESCRIPTION {
  Booking = 'Booking Payment',
  Subscription = 'Subscription Payment',
}

export enum GRIEVANCE_STATUS {
  Pending = 1,
  InReview = 2,
  Closed = 3,
  Hold = 4,
  Invalid = 5,
}

export enum BOOKING_ALLOTMENT_PROGRESS_STATUS {
  Processing = 1,
  Processed = 2,
}

export enum BOOKING_QUEUE_STATUS {
  Pending = 1,
  Processing = 2,
  Processed = 3,
}

export enum PROCESS_TYPE {
  BookingInitialSession = 1,
  BookingQueueSession = 2,
}

export enum PAYMENT_TRANSACTION_STATUS {
  Initiated = 1,
  Captured = 2,
  Refunded = 3,
  Failed = 4,
}

export enum PAYMENT_TRANSACTION_STATUS_LABEL {
  Initiated = 'Initiated',
  Captured = 'Captured',
  Refunded = 'Refunded',
  Failed = 'Failed',
}

export enum LOG_FOLDER_LOCATION {
  TrainerAssignment = 'trainer-assignment-logs',
  RazorpayX = 'razorpay-x-logs',
  ZoomSignature = 'zoom-signature-logs',
}

export enum SEARCH_CATEGORY {
  Service = 1,
  Blog = 2,
  Library = 3,
  LibraryDirectory = 4,
}

export enum REPORT_ID {
  TotalRevenue = 1,
  MonthlyServiceRevenue = 2,
  MonthlySubscriptionRevenue = 3,
  TotalSession = 4,
  VisitorsImpression = 5,
  TopServices = 6,
  ServiceCategoryWiseSession = 7,
  TrainerRating = 8,
  CityWiseBookingVsRevenue = 9,
  MonthlyUserEngagement = 10,
  CustomerSatisfaction = 11,
  TopTrainer = 12,
}

export enum NOTIFICATION_FOR {
  All = 1,
  User = 2,
  Trainer = 3,
}

export enum ENTITY_TYPE_LABEL_FOR_MEDIA {
  Highlight = 'Highlight',
  Services = 'Services',
  Identity = 'Identity',
  Post = 'Post',
  Events = 'Events',
  Blogs = 'Blogs',
  Profile = 'Profile',
  Certificates = 'Certificates',
  Session = 'Session',
  ServiceCategory = 'ServiceCategory',
  SystemHelp = 'SystemHelp',
  LibraryContent = 'LibraryContent',
  LibraryDirectory = 'LibraryDirectory',
  Notification = 'Notification',
  Grievances = 'Grievances',
}
export enum SYSTEM_HELP_TARGET_AUDIENCE {
  All = 'A',
  Trainer = 'T',
  User = 'U',
}

export enum SERVICE_METHODS {
  GET = 'GET',
  GET_CONFIG = 'GET_CONFIG',
  POST = 'POST',
  POST_CONFIG = 'POST_CONFIG',
  PUT = 'PUT',
  PUT_CONFIG = 'PUT_CONFIG',
  DELETE = 'DELETE',
  DELETE_CONFIG = 'DELETE_CONFIG',
  REQUEST = 'REQUEST',
}

export enum DATE_FORMAT {
  'DD-Mon-YYYY' = 1, // 01-Mar-2023
  'DD-MM-YYYY' = 2, // 01-03-2023
  'YYYY-MM-DD' = 3, // 2023-01-03
  'MM-DD-YYYY' = 4,
}

export type TDateFormat = 1 | 2 | 3 | 4;

export enum PAYOUT_PAYMENT_STATUS {
  'queued' = 'queued',
  'pending' = 'pending',
  'rejected' = 'rejected',
  'processing' = 'processing',
  'processed' = 'processed',
  'cancelled' = 'cancelled',
  'reversed' = 'reversed',
  'failed' = 'failed',
}

export enum PAYOUT_MODE {
  'NEFT' = 'NEFT',
  'RTGS' = 'RTGS',
  'IMPS' = 'IMPS',
  'card' = 'card',
}

export enum PAYOUT_TRANSACTION_PURPOSE {
  'refund' = 'refund',
  'cashback' = 'cashback',
  'payout' = 'payout',
  'salary' = 'salary',
  'utility bill' = 'utility bill',
  'vendor bill' = 'vendor bill',
}

export enum PAYOUT_PAYMENT_METHOD {
  'check' = 'C',
  'online' = 'O',
}

export enum ID_LENGTH {
  Application = 7,
  User = 9,
}

export const DAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export enum FAQS_TYPE {
  Application = 2,
  Service = 1,
}

export enum TAX_TRANSACTION_ENTITY_TYPE {
  Booking = 'booking',
  Subscription = 'subscription',
}

export enum TAX_COMPONENT {
  IGST = 'igst',
  CGST = 'cgst',
  SGST = 'sgst',
}

export enum LIBRARY_STATUS {
  Draft = 1,
  Published = 2,
  Discontinued = 3,
}

export enum SERVICE_TYPE {
  Free = 'F',
}
