import Razorpay from 'razorpay';
import {
  BOOKING_QUEUE_STATUS,
  BOOKING_REFUND_STATUS,
  BOOKING_STATUS,
  DATE_DIFFERENCE_IN,
  PAYMENT_ENTITY_TYPE_ENUM,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_TRANSACTION_TYPE,
  PAYOUT_PAYMENT_STATUS,
  STATIC_ROLE,
  SUBSCRIPTION_STATUS,
  SYSTEM_CONFIGURATION_KEYS,
} from '../utils/app-enumeration';
import {
  convertTo24HoursFormat,
  convertToReadableTime,
  dateFormat,
  encryptData,
  fnDateDifference,
  formatReqDateStringToDbDate,
  generateGUID,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnknownError,
} from '../utils/shared-functions';
import {
  DEBUG_MODE,
  DEBUG_MODE_RECIPIENT,
  RP_KEY_ID,
  RP_KEY_SECRET,
  RP_WEBHOOK_SECRET,
  RPX_WEBHOOK_SECRET,
} from '../config/env.var';
import { Request } from 'express';
import Booking, { IBooking, IBookingInstance } from '../model/booking.model';
import {
  PAYMENT_ALREADY_CAPTURED,
  PAYMENT_TIME_LIMIT_EXCEEDED,
  UNABLE_TO_REFUND_AS_PAYMENT_NOT_CAPTURE,
  UNPROCESSABLE_ENTITY_CODE,
  failCreateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import PgApiRequestResponse from '../model/pg-api-request-response.model';
import PgWhRequest from '../model/pg-wh-request.model';
import PaymentTransaction, {
  IPaymentTransactionInstance,
} from '../model/payment-transaction.model';
import { Op, Sequelize, Transaction, where } from 'sequelize';
import dbContext from '../config/dbContext';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import Subscription, { ISubscription, ISubscriptionInstance } from '../model/subscription.model';
import BookingQueue from '../model/booking_queue.model';
import {
  assignTrainerToOfflineBookingService,
  confirmTrainerSlotBookingQueue,
} from './booking.service';
import {
  bookingConfirmationEmail,
  eventSubscriptionEmail,
  IBookingConfirmation,
  libraryItemSubscriptionEmail,
  payoutProcessedAdminEmail,
  payoutProcessedTrainerEmail,
  payoutReversedAdminEmail,
  subscriptionPackageEmail,
} from './email-notification.service';
import Events from '../model/events.model';
import UserInformation from '../model/user-information.model';
import Service from '../model/service.model';
import SubscriptionPackages from '../model/subscription-packages.model';
import LibraryDirectories from '../model/library-directories.model';
import LibraryContent from '../model/library-content.model';
import { sendTwoFactorOtp } from '../helpers/sms-helper';
import AppUser from '../model/app-user.model';
import RevenueSplitHeader, {
  IRevenueSplitHeaderInstance,
} from '../model/revenue-split-header.model';
import RevenueSplitDetails from '../model/revenue-split-details.model';
import TrainerSlotBookingQueue from '../model/trainer_slot_booking_queue.model';
const crypto = require('crypto');

const razorPayConfig = {
  key_id: RP_KEY_ID,
  key_secret: RP_KEY_SECRET,
};

enum RP_EVENT {
  PaymentCaptured = 'payment.captured',
  RefundProcessed = 'refund.processed',
  PaymentFailed = 'payment.failed',
}

interface IPgLogHandler {
  entity_id: number;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
  request: any;
  request_dt: Date;
  response: any;
  response_dt: Date;
}

interface IWhLogHandler {
  request: any;
  request_dt: Date;
}

interface IGeneratPaymentOrder {
  amount: number;
  entity_origin_id?: number;
  currency: string;
  entity_record_id: number;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
  user_id: number;
}

interface IHandleEntityPaymentAndRefund {
  entity_origin_id?: number | null;
  entity_record_id: number;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
}

interface IHandleEntityPaymentStatus extends IHandleEntityPaymentAndRefund {
  transaction_amount?: number | null;
  user_id: number;
}
interface IGenerateRefund {
  entity_record_id: number;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
  refund_amount: number;
  cancellation_charge: number;
  refund_reason: string;
  user_id: number;
}

interface IBookingsEmailDatavalues extends Omit<IBooking, 'dataValues'> {
  service_title: string;
  trainer_name: string;
  trainer_email: string;
  package_title: string;
}

interface IBookingEmail extends IBookingInstance {
  dataValues: IBookingsEmailDatavalues;
}

interface ISubscriptionEmailDatavalues extends Omit<ISubscription, 'dataValues'> {
  package_title: string;
}

interface ISubscriptionEmail extends ISubscriptionInstance {
  dataValues: ISubscriptionEmailDatavalues;
}

interface IEventSubscriptionEmailDatavalues extends Omit<ISubscription, 'dataValues'> {
  title: string;
  event_start_date: Date | null;
  event_end_date: Date | null;
  event_start_time: Date | null;
  event_end_time: Date | null;
  venue: string;
}

interface IEventSubscriptionEmail extends ISubscriptionInstance {
  dataValues: IEventSubscriptionEmailDatavalues;
}

interface ITraineRSH extends IRevenueSplitHeaderInstance {
  dataValues: {
    trainer_name: string;
    from_date: string;
    to_date: string;
    trainer_email: string;
    amount_paid: string;
  } & Omit<IRevenueSplitHeaderInstance, 'dataValues'>;
}

const pgReqResLogHandler = async (payload: IPgLogHandler) => {
  try {
    await PgApiRequestResponse.create({
      entity_id: payload.entity_id,
      entity_type: payload.entity_type,
      pg_request: payload.request,
      pg_request_dt: payload.request_dt,
      pg_response: payload.response,
      pg_response_dt: payload.response_dt,
    });
    return resSuccess();
  } catch (e) {
    return resUnknownError({ data: e });
  }
};

const whLogHandler = async (payload: IWhLogHandler) => {
  try {
    await PgWhRequest.create({
      wh_request: payload.request,
      wh_request_dt: payload.request_dt,
    });
    return resSuccess();
  } catch (e) {
    return resUnknownError({ data: e });
  }
};

export const generatePaymentOrder = async (payload: IGeneratPaymentOrder, trn?: Transaction) => {
  let logPaylaod: IPgLogHandler = {
    entity_id: payload.entity_record_id,
    entity_type: payload.entity_type,
    request: null,
    request_dt: getLocalDate(),
    response: null,
    response_dt: getLocalDate(),
  };
  const innerTrn = trn ? undefined : await dbContext.transaction();
  try {
    const razorpayOrderDTO = {
      amount: Number((payload.amount * 100).toFixed(2)),
      currency: payload.currency,
      receipt: generateGUID(),
    };

    logPaylaod = { ...logPaylaod, request: razorpayOrderDTO, request_dt: getLocalDate() };
    const razorPay = new Razorpay(razorPayConfig);
    const order = await razorPay.orders.create(razorpayOrderDTO);
    const paymentTrnPayload = {
      entity_origin_id: payload.entity_origin_id,
      entity_type: payload.entity_type,
      entity_record_id: payload.entity_record_id,
      user_id: payload.user_id,
      transaction_initiate_date: getLocalDate(),
      transaction_amount: payload.amount,
      transaction_currency: payload.currency,
      transaction_type: PAYMENT_TRANSACTION_TYPE.Credit,
      receipt: razorpayOrderDTO.receipt,
      pg_order_id: order.id,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Initiated,
    };
    const resCreatePaymentTrn = await PaymentTransaction.create(paymentTrnPayload, {
      transaction: trn || innerTrn,
    });

    if (!(resCreatePaymentTrn && resCreatePaymentTrn.dataValues)) {
      if (innerTrn) {
        await innerTrn.rollback();
      }
      return resUnknownError({ message: failCreateMessage('Payment transaction') });
    }

    const invoiceNumberPrefixConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.InvoiceNumberPrefix,
      trn || innerTrn
    );

    await PaymentTransaction.update(
      {
        invoice_number:
          (invoiceNumberPrefixConfig
            ? invoiceNumberPrefixConfig.dataValues.config_value + '-'
            : '') + resCreatePaymentTrn.dataValues.id,
      },
      { where: { id: resCreatePaymentTrn.dataValues.id }, transaction: trn || innerTrn }
    );

    if (innerTrn) {
      await innerTrn.commit();
    }
    logPaylaod = { ...logPaylaod, response: order, response_dt: getLocalDate() };
    return resSuccess({ data: order });
  } catch (e) {
    if (innerTrn) {
      await innerTrn.rollback();
    }
    logPaylaod = { ...logPaylaod, response: e, response_dt: getLocalDate() };
    throw e;
  } finally {
    pgReqResLogHandler(logPaylaod);
  }
};

export const generateRefund = async (payload: IGenerateRefund, trn?: Transaction) => {
  let logPaylaod: IPgLogHandler = {
    entity_id: payload.entity_record_id,
    entity_type: payload.entity_type,
    request: null,
    request_dt: getLocalDate(),
    response: null,
    response_dt: getLocalDate(),
  };
  try {
    const refTransaction = await PaymentTransaction.findOne({
      where: {
        entity_type: payload.entity_type,
        entity_record_id: payload.entity_record_id,
        transaction_type: PAYMENT_TRANSACTION_TYPE.Credit,
      },
      transaction: trn,
    });

    if (!(refTransaction && refTransaction.dataValues)) {
      logPaylaod = {
        ...logPaylaod,
        response: notFoundMessage('Payment transaction'),
        response_dt: getLocalDate(),
      };
      return resNotFound({ message: notFoundMessage('Payment transaction') });
    }

    if (!refTransaction.dataValues.pg_payment_entity_id) {
      logPaylaod = {
        ...logPaylaod,
        response: UNABLE_TO_REFUND_AS_PAYMENT_NOT_CAPTURE,
        response_dt: getLocalDate(),
      };
      return resError({
        code: UNPROCESSABLE_ENTITY_CODE,
        message: UNABLE_TO_REFUND_AS_PAYMENT_NOT_CAPTURE,
      });
    }

    const rpRefundDTO = {
      amount: payload.refund_amount * 100,
      notes: {
        notes_key_1: payload.refund_reason,
      },
      receipt: generateGUID(),
    };
    logPaylaod = { ...logPaylaod, request: rpRefundDTO, response_dt: getLocalDate() };
    const razorPay = new Razorpay(razorPayConfig);
    const rpRefund = await razorPay.payments.refund(
      refTransaction.dataValues.pg_payment_entity_id,
      rpRefundDTO
    );

    logPaylaod = { ...logPaylaod, response: rpRefund, request_dt: getLocalDate() };
    const paymentTrnPayload = {
      entity_origin_id: refTransaction.dataValues.entity_origin_id,
      entity_type: refTransaction.dataValues.entity_type,
      entity_record_id: refTransaction.dataValues.entity_record_id,
      user_id: refTransaction.dataValues.user_id,
      transaction_initiate_date: getLocalDate(),
      transaction_amount: payload.refund_amount,
      transaction_currency: rpRefund.currency,
      transaction_type: PAYMENT_TRANSACTION_TYPE.Debit,
      receipt: rpRefundDTO.receipt,
      invoice_number: refTransaction.dataValues.invoice_number,
      pg_order_id: rpRefund.id,
      pg_payment_entity_id: rpRefund.payment_id,
      acquirer_data: rpRefund.acquirer_data,
      original_payment_transaction_id: refTransaction.dataValues.id,
      refunded_by: payload.user_id,
      cancellation_charge: payload.cancellation_charge,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Initiated,
    };
    await PaymentTransaction.create(paymentTrnPayload, { transaction: trn });

    return resSuccess({ data: rpRefund });
  } catch (e) {
    logPaylaod = { ...logPaylaod, response: e, request_dt: getLocalDate() };
    throw e;
  } finally {
    pgReqResLogHandler(logPaylaod);
  }
};

export const verifyCapturedPayment = async (req: Request) => {
  try {
    whLogHandler({ request: req, request_dt: getLocalDate() });
    const rpSignature = req.headers['x-razorpay-signature'];
    const sha256 = crypto.createHmac('sha256', RP_WEBHOOK_SECRET);
    sha256.update(JSON.stringify(req.body));
    const base64encoded = sha256.digest('hex');
    if (base64encoded === rpSignature) {
      if (req.body.event === RP_EVENT.RefundProcessed) {
        handleRefundPayment(req)
          .then((res) => {})
          .catch((e) =>
            console.log('### Error while capturing rp wh request. Fn handleRefundPayment ###', e)
          );
      } else if (req.body.event === RP_EVENT.PaymentFailed) {
        handleFailedPayment(req)
          .then((res) => {})
          .catch((e) =>
            console.log('### Error while capturing rp wh request. Fn handleFailedPayment ###', e)
          );
      } else if (req.body.event === RP_EVENT.PaymentCaptured) {
        handleCapturedPayment(req)
          .then((res) => {})
          .catch((e) =>
            console.log('### Error while capturing rp wh request. Fn handleCapturedPayment ###', e)
          );
      }
    }
  } catch (e) {
    console.log('### Error while capturing rp wh request. Fn capturePayment ###', e);
  }
  return resSuccess();
};

const handleCapturedPayment = async (req: Request) => {
  try {
    const whReqBody = req.body;
    const whPaymentEntity = whReqBody.payload.payment.entity;

    const paymentTrnToCapture = await PaymentTransaction.findOne({
      where: { pg_order_id: whPaymentEntity.order_id },
    });
    if (!(paymentTrnToCapture && paymentTrnToCapture.dataValues)) {
      return resNotFound({ message: notFoundMessage('Payment transaction') });
    }

    if (
      paymentTrnToCapture.dataValues.pg_payment_entity_id &&
      paymentTrnToCapture.dataValues.payment_transaction_status ===
        PAYMENT_TRANSACTION_STATUS.Captured
    ) {
      return resBadRequest({ message: PAYMENT_ALREADY_CAPTURED });
    }

    const paymentTrnPayload = {
      pg_account_id: whReqBody.account_id,
      pg_payment_entity_id: whPaymentEntity.id,
      pg_event_id: req.headers['x-razorpay-event-id'] as string,
      pg_signature: req.headers['x-razorpay-signature'] as string,
      payment_captured_date: getLocalDate(),
      payment_method: whPaymentEntity.method,
      payment_method_source:
        whPaymentEntity.card_id ||
        whPaymentEntity.vpa ||
        whPaymentEntity.bank ||
        whPaymentEntity.wallet,
      card_last_four_digits: whPaymentEntity.card ? encryptData(whPaymentEntity.card.last4) : null,
      card_expiry: null, // Don't have card expiry property in wh request
      acquirer_data: whPaymentEntity.acquirer_data,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Captured,
      payment_failed_reason: null,
    };

    if (
      !paymentTrnToCapture.dataValues.pg_payment_entity_id &&
      paymentTrnToCapture.dataValues.payment_transaction_status ===
        PAYMENT_TRANSACTION_STATUS.Failed &&
      paymentTrnToCapture.dataValues.is_failed_by_job === '1'
    ) {
      await PaymentTransaction.update(paymentTrnPayload, {
        where: { id: paymentTrnToCapture.dataValues.id },
      });

      const resRefund = handleRefundForCapturedPayment(
        {
          ...paymentTrnToCapture.dataValues,
          ...paymentTrnPayload,
        },
        whPaymentEntity.id
      );
      return resRefund;
    }

    await PaymentTransaction.update(
      { ...paymentTrnPayload },
      {
        where: { id: paymentTrnToCapture.dataValues.id },
      }
    );

    handleEntityPaymentStatus({
      entity_origin_id: paymentTrnToCapture.dataValues.entity_origin_id,
      entity_record_id: paymentTrnToCapture.dataValues.entity_record_id,
      entity_type: paymentTrnToCapture.dataValues.entity_type,
      transaction_amount: paymentTrnToCapture.dataValues.transaction_amount,
      user_id: paymentTrnToCapture.dataValues.user_id,
    });
  } catch (e) {
    throw e;
  }
};

const handleRefundForCapturedPayment = async (
  paymentTransaction: IPaymentTransactionInstance['dataValues'],
  paymentEntityId: string
) => {
  let logPaylaod: IPgLogHandler = {
    entity_id: paymentTransaction.entity_record_id,
    entity_type: paymentTransaction.entity_type,
    request: null,
    request_dt: getLocalDate(),
    response: null,
    response_dt: getLocalDate(),
  };
  try {
    const rpRefundDTO = {
      amount: paymentTransaction.transaction_amount * 100,
      notes: {
        notes_key_1: PAYMENT_TIME_LIMIT_EXCEEDED,
      },
      receipt: generateGUID(),
    };
    logPaylaod = { ...logPaylaod, response: rpRefundDTO, response_dt: getLocalDate() };
    const razorPay = new Razorpay(razorPayConfig);
    const rpRefund = await razorPay.payments.refund(paymentEntityId, rpRefundDTO);

    logPaylaod = { ...logPaylaod, request: rpRefund, request_dt: getLocalDate() };
    const paymentTrnPayload = {
      entity_origin_id: paymentTransaction.entity_origin_id,
      entity_type: paymentTransaction.entity_type,
      entity_record_id: paymentTransaction.entity_record_id,
      user_id: paymentTransaction.user_id,
      transaction_initiate_date: getLocalDate(),
      transaction_amount: paymentTransaction.transaction_amount,
      transaction_currency: rpRefund.currency,
      transaction_type: PAYMENT_TRANSACTION_TYPE.Debit,
      receipt: rpRefundDTO.receipt,
      invoice_number: paymentTransaction.invoice_number,
      pg_order_id: rpRefund.id,
      pg_payment_entity_id: rpRefund.payment_id,
      acquirer_data: rpRefund.acquirer_data,
      original_payment_transaction_id: paymentTransaction.id,
      refunded_by: paymentTransaction.user_id,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Initiated,
    };
    await PaymentTransaction.create(paymentTrnPayload);
    return resSuccess({ data: rpRefund });
  } catch (e) {
    throw e;
  } finally {
    pgReqResLogHandler(logPaylaod);
  }
};

const handleRefundPayment = async (req: Request) => {
  try {
    const whReqBody = req.body;
    const whPaymentEntity = whReqBody.payload.refund.entity;

    const paymentTrnToCapture = await PaymentTransaction.findOne({
      where: { pg_order_id: whPaymentEntity.id },
    });
    if (!(paymentTrnToCapture && paymentTrnToCapture.dataValues)) {
      return resNotFound({ message: notFoundMessage('Payment transaction') });
    }

    if (
      paymentTrnToCapture.dataValues.pg_event_id &&
      paymentTrnToCapture.dataValues.payment_transaction_status ===
        PAYMENT_TRANSACTION_STATUS.Refunded
    ) {
      return resBadRequest({ message: PAYMENT_ALREADY_CAPTURED });
    }

    const paymentTrnPayload = {
      pg_account_id: whReqBody.account_id,
      pg_payment_entity_id: whPaymentEntity.payment_id,
      pg_event_id: req.headers['x-razorpay-event-id'] as string,
      pg_signature: req.headers['x-razorpay-signature'] as string,
      payment_captured_date: getLocalDate(),
      acquirer_data: whPaymentEntity.acquirer_data,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Refunded,
      payment_failed_reason: null,
    };
    await PaymentTransaction.update(paymentTrnPayload, {
      where: { id: paymentTrnToCapture.dataValues.id },
    });

    handleEntityRefundStatus({
      entity_origin_id: paymentTrnToCapture.dataValues.entity_origin_id,
      entity_record_id: paymentTrnToCapture.dataValues.entity_record_id,
      entity_type: paymentTrnToCapture.dataValues.entity_type,
    });
  } catch (e) {
    throw e;
  }
};

const handleFailedPayment = async (req: Request) => {
  try {
    const whReqBody = req.body;
    const whPaymentEntity = whReqBody.payload.payment.entity;

    const paymentTrnToCapture = await PaymentTransaction.findOne({
      where: { pg_order_id: whPaymentEntity.order_id },
    });
    if (!(paymentTrnToCapture && paymentTrnToCapture.dataValues)) {
      return resNotFound({ message: notFoundMessage('Payment transaction') });
    }

    const paymentTrnPayload = {
      pg_account_id: whReqBody.account_id,
      pg_payment_entity_id: whPaymentEntity.payment_id,
      pg_event_id: req.headers['x-razorpay-event-id'] as string,
      pg_signature: req.headers['x-razorpay-signature'] as string,
      payment_captured_date: getLocalDate(),
      acquirer_data: whPaymentEntity.acquirer_data,
      payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Failed,
      payment_failed_reason: whPaymentEntity.error_description,
    };
    await PaymentTransaction.update(paymentTrnPayload, {
      where: { id: paymentTrnToCapture.dataValues.id },
    });

    handleEntityFailedStatus({
      entity_origin_id: paymentTrnToCapture.dataValues.entity_origin_id,
      entity_record_id: paymentTrnToCapture.dataValues.entity_record_id,
      entity_type: paymentTrnToCapture.dataValues.entity_type,
    });
  } catch (e) {
    throw e;
  }
};

const handleEntityPaymentStatus = (data: IHandleEntityPaymentStatus) => {
  const { entity_origin_id, entity_record_id, entity_type, transaction_amount, user_id } = data;

  switch (entity_type) {
    case PAYMENT_ENTITY_TYPE_ENUM.Booking:
      updateBookingPayment(entity_record_id, entity_type, user_id, transaction_amount);
      break;
    case PAYMENT_ENTITY_TYPE_ENUM.Subscription:
    case PAYMENT_ENTITY_TYPE_ENUM.Event:
    case PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory:
    case PAYMENT_ENTITY_TYPE_ENUM.LibraryContent:
      updateSubscriptionPayment(entity_record_id, entity_type, user_id, transaction_amount);
      break;
  }
};

const sendSubscriptionEmail = async (
  entity_record_id: number,
  entity_type: PAYMENT_ENTITY_TYPE_ENUM,
  user_id: number,
  transaction_amount?: number | null
) => {
  const userInfo = await getUserNameEmail(user_id);
  if (!transaction_amount) transaction_amount = 0;
  switch (entity_type) {
    case PAYMENT_ENTITY_TYPE_ENUM.Booking:
      const getBookingDetail = await (<Promise<IBookingEmail>>Booking.findOne({
        include: [
          {
            model: Service,
            as: 'service',
            attributes: [],
          },
        ],
        attributes: [
          'schedule_date',
          'schedule_time',
          'booking_number',
          [Sequelize.literal(`"service"."service_title"`), 'service_title'],
        ],
        where: {
          id: entity_record_id,
        },
      }));
      const bookingData = getBookingDetail?.dataValues;
      if (userInfo?.user_email && bookingData)
        await bookingConfirmationEmail(
          {
            event_name: bookingData.service_title,
            service_title: bookingData.service_title,
            username: userInfo.username,
            booking_number: bookingData.booking_number || '',
            total_amount: transaction_amount,
            schedule_start_date: bookingData?.schedule_date,
            schedule_start_time: bookingData.schedule_time,
          },
          !DEBUG_MODE ? userInfo?.user_email : DEBUG_MODE_RECIPIENT
        );
      break;
    case PAYMENT_ENTITY_TYPE_ENUM.Subscription:
      const subscriptionData = await (<Promise<ISubscriptionEmail>>Subscription.findOne({
        where: {
          id: entity_record_id,
        },
        include: [
          {
            model: SubscriptionPackages,
            as: 'package',
            attributes: [],
          },
        ],
        attributes: [
          'expiry_date',
          [Sequelize.literal(`"package"."package_title"`), 'package_title'],
        ],
      }));

      const subData = subscriptionData?.dataValues;
      if (userInfo?.user_email && subData)
        await subscriptionPackageEmail(
          {
            username: userInfo.username ? userInfo.username : 'User',
            package_title: subData?.package_title,
            price: transaction_amount,
            expiry_date: dateFormat(subData?.expiry_date),
          },
          !DEBUG_MODE ? userInfo.user_email : DEBUG_MODE_RECIPIENT
        );

      break;
    case PAYMENT_ENTITY_TYPE_ENUM.Event:
      const getEventDetails = await (<Promise<IEventSubscriptionEmail>>Subscription.findOne({
        include: [
          {
            model: Events,
            as: 'event',
            attributes: [],
          },
        ],
        attributes: [
          'entity_record_id',
          [Sequelize.literal(`"event"."title"`), 'title'],
          [Sequelize.literal(`"event"."venue"`), 'venue'],
          [Sequelize.literal(`"event"."event_start_date"`), 'event_start_date'],
          [Sequelize.literal(`"event"."event_start_time"`), 'event_start_time'],
          [Sequelize.literal(`"event"."event_end_date"`), 'event_end_date'],
          [Sequelize.literal(`"event"."event_end_time"`), 'event_end_time'],
        ],
        where: { id: entity_record_id },
      }));

      const data = getEventDetails?.dataValues;
      if (userInfo?.user_email && data)
        await eventSubscriptionEmail(
          {
            event_name: data?.title,
            username: userInfo.username,
            total_amount: transaction_amount,
            venue: data?.venue,
            schedule_start_date: dateFormat(data?.event_start_date),
            schedule_end_date: dateFormat(data?.event_end_date),
            schedule_start_time: convertToReadableTime(data?.event_start_time),
            schedule_end_time: convertToReadableTime(data?.event_end_time),
          },
          !DEBUG_MODE ? userInfo?.user_email : DEBUG_MODE_RECIPIENT
        );
      break;
    case PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory:
      const getLibraryID = await Subscription.findOne({
        where: { id: entity_record_id },
      });

      if (!getLibraryID?.dataValues.entity_record_id) break;
      const libraryDirectoryData = await LibraryDirectories.findOne({
        where: { id: getLibraryID.dataValues.entity_record_id },
      });

      if (userInfo?.user_email && libraryDirectoryData)
        await libraryItemSubscriptionEmail(
          {
            username: userInfo.username ? userInfo.username : 'User',
            content_name: libraryDirectoryData.dataValues.directory_name,
            price: transaction_amount,
          },
          !DEBUG_MODE ? userInfo.user_email : DEBUG_MODE_RECIPIENT
        );
      break;
    case PAYMENT_ENTITY_TYPE_ENUM.LibraryContent:
      const getLibraryContentID = await (<Promise<IEventSubscriptionEmail>>Subscription.findOne({
        where: { id: entity_record_id },
      }));

      if (!getLibraryContentID.dataValues.entity_record_id) break;
      const libraryContentData = await LibraryContent.findOne({
        where: { id: getLibraryContentID.dataValues.entity_record_id },
      });

      if (userInfo?.user_email && libraryContentData)
        await libraryItemSubscriptionEmail(
          {
            username: userInfo.username ? userInfo.username : 'User',
            content_name: libraryContentData.dataValues.title,
            price: transaction_amount,
          },
          !DEBUG_MODE ? userInfo.user_email : DEBUG_MODE_RECIPIENT
        );
      break;
  }
};

const getUserNameEmail = async (userId: number) => {
  const user = await UserInformation.findOne({
    where: { app_user_id: userId },
  });
  if (user?.dataValues) {
    return { username: user.dataValues.full_name, user_email: user.dataValues.email };
  }
  return null;
};

const updateBookingPayment = async (
  id: number,
  entity_type: PAYMENT_ENTITY_TYPE_ENUM,
  user_id: number,
  transaction_amount: number | null | undefined
) => {
  try {
    await Booking.update({ booking_status: BOOKING_STATUS.BookingConfirmed }, { where: { id } });

    const bookingRes = await Booking.findOne({ where: { id: id } });

    if (bookingRes && bookingRes.dataValues) {
      await confirmTrainerSlotBookingQueue(bookingRes.dataValues.id);

      if (!bookingRes.dataValues.service_otp) {
        // VP-301 as now not using BookingQueue so comment out below code
        // const trainerAssignmentCutoffHoursConfig = await getSystemConfigurationValueByKey(
        //   SYSTEM_CONFIGURATION_KEYS.TrainerAssignmentCutoffHours
        // );
        // if (
        //   !(trainerAssignmentCutoffHoursConfig && trainerAssignmentCutoffHoursConfig.dataValues)
        // ) {
        //   return resNotFound({
        //     message: notFoundMessage('Trainer assignment cutoff hours config'),
        //   });
        // }

        // const isRunTimeAssignment =
        //   fnDateDifference(
        //     getLocalDate(),
        //     new Date(
        //       `${bookingRes.dataValues.schedule_date}T${bookingRes.dataValues.schedule_time}`
        //     ),
        //     DATE_DIFFERENCE_IN.Hours
        //   ) < Number(trainerAssignmentCutoffHoursConfig.dataValues.config_value);

        // if (isRunTimeAssignment) {
        //   await BookingQueue.create({
        //     booking_id: bookingRes.dataValues.id,
        //     status: BOOKING_QUEUE_STATUS.Pending,
        //   });
        // }

        await sendSubscriptionEmail(id, entity_type, user_id, transaction_amount);
      } else {
        // VP-301
        // await assignTrainerToOfflineBookingService(bookingRes.dataValues.id);
        try {
          if (!DEBUG_MODE) {
            const bookingUser = await AppUser.findOne({
              where: { id: bookingRes.dataValues.user_id, deleted: '0' },
            });

            if (bookingUser && bookingUser.dataValues) {
              await sendTwoFactorOtp(
                bookingUser.dataValues.username,
                bookingRes.dataValues.service_otp
              );
            }
          }
          await sendSubscriptionEmail(id, entity_type, user_id, transaction_amount);
        } catch (e) {}
      }
    }
  } catch (e) {
    throw e;
  }
};

const updateSubscriptionPayment = async (
  id: number,
  entity_type: PAYMENT_ENTITY_TYPE_ENUM,
  user_id: number,
  transaction_amount?: number | null
) => {
  try {
    await Subscription.update(
      { subscription_status: SUBSCRIPTION_STATUS.SubscriptionConfirmed },
      { where: { id } }
    );

    await sendSubscriptionEmail(id, entity_type, user_id, transaction_amount);
  } catch (e) {
    throw e;
  }
};

const handleEntityRefundStatus = async (data: IHandleEntityPaymentAndRefund) => {
  const { entity_origin_id, entity_record_id, entity_type } = data;
  switch (entity_type) {
    case PAYMENT_ENTITY_TYPE_ENUM.Booking:
      await Booking.update(
        { refund_status: BOOKING_REFUND_STATUS.Refunded },
        { where: { id: entity_record_id } }
      );
  }
};

const handleEntityFailedStatus = async (data: IHandleEntityPaymentAndRefund) => {
  const { entity_origin_id, entity_record_id, entity_type } = data;
  switch (entity_type) {
    case PAYMENT_ENTITY_TYPE_ENUM.Booking:
      await Booking.update(
        { booking_status: BOOKING_STATUS.Failed },
        { where: { id: entity_record_id } }
      );
      break;
    case PAYMENT_ENTITY_TYPE_ENUM.Subscription:
      await Subscription.update(
        { subscription_status: SUBSCRIPTION_STATUS.Failed },
        { where: { id: entity_record_id } }
      );
      break;
  }
};

export const verifyCapturedPayout = async (req: Request) => {
  try {
    whLogHandler({ request: req, request_dt: getLocalDate() });
    const rpSignature = req.headers['x-razorpay-signature'];
    const sha256 = crypto.createHmac('sha256', RPX_WEBHOOK_SECRET);
    sha256.update(JSON.stringify(req.body));
    const base64encoded = sha256.digest('hex');
    if (base64encoded === rpSignature) {
      handleCapturedPayout(req)
        .then((res) => {})
        .catch((e) =>
          console.log('### Error while capturing rp wh request. Fn handleCapturedPayout ###', e)
        );
    }
  } catch (e) {
    console.log('### Error while capturing rpx wh request. Fn capturePayout ###', e);
  }
  return resSuccess();
};

export const handleCapturedPayout = async (req: Request) => {
  try {
    const payoutEntity = req.body.payload.payout.entity;
    const rshToCapture = await RevenueSplitHeader.findOne({
      where: { transaction_ref_no: payoutEntity.id },
    });
    if (!(rshToCapture && rshToCapture.dataValues)) {
      return resNotFound({ message: notFoundMessage('Payout revenue split header') });
    }

    const trn = await dbContext.transaction();
    try {
      await RevenueSplitHeader.update(
        {
          payment_status: payoutEntity.status,
          ...(payoutEntity.failure_reason ? { failure_reason: payoutEntity.failure_reason } : {}),
        },
        { where: { id: rshToCapture.dataValues.id }, transaction: trn }
      );

      if (payoutEntity.status === PAYOUT_PAYMENT_STATUS.processed) {
        const rsdBookings = await RevenueSplitDetails.findAll({
          where: {
            rev_split_header_id: rshToCapture.dataValues.id,
          },
          transaction: trn,
        });

        await Booking.update(
          {
            paid_to_trainer: '1',
          },
          {
            where: {
              id: { [Op.in]: rsdBookings.map((objRsd) => objRsd.booking_id) },
            },
            transaction: trn,
          }
        );
      }
      await trn.commit();
      sendEmailForPayout(
        rshToCapture.dataValues.id,
        payoutEntity.status,
        payoutEntity.failure_reason
      );
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

export const sendEmailForPayout = async (
  rshId: number,
  payoutStatus: PAYOUT_PAYMENT_STATUS,
  failureReason?: string
) => {
  try {
    const rshDetails = await (<Promise<ITraineRSH>>RevenueSplitHeader.findOne({
      include: [
        { model: UserInformation, as: 'trainer_ui', attributes: [] },
        {
          model: RevenueSplitDetails,
          as: 'RSD',
          attributes: [],
          include: [{ model: Booking, as: 'bookings', attributes: [] }],
        },
      ],
      attributes: [
        'amount_paid',
        [Sequelize.literal('"trainer_ui"."full_name"'), 'trainer_name'],
        [Sequelize.literal('"trainer_ui"."email"'), 'trainer_email'],
        [Sequelize.fn('min', Sequelize.col('RSD->bookings.schedule_date')), 'from_date'],
        [Sequelize.fn('max', Sequelize.col('RSD->bookings.schedule_date')), 'to_date'],
      ],
      where: { id: rshId },
      group: ['revenue_split_header.id', 'trainer_ui.full_name', 'trainer_ui.email'],
    }));

    if (!(rshDetails && rshDetails.dataValues)) {
      return resError({ message: notFoundMessage('Revenue split header') });
    }

    const adminUser = await AppUser.findOne({ where: { role_id: STATIC_ROLE.SuperAdmin } });
    if (!(adminUser && adminUser.dataValues)) {
      return resError({ message: notFoundMessage('Admin user') });
    }

    if (payoutStatus === PAYOUT_PAYMENT_STATUS.processed) {
      payoutProcessedAdminEmail(
        {
          member_name: rshDetails.dataValues.trainer_name,
          from_date: rshDetails.dataValues.from_date,
          to_date: rshDetails.dataValues.to_date,
          amount: rshDetails.dataValues.amount_paid,
        },
        adminUser.dataValues.username
      );

      payoutProcessedTrainerEmail(
        {
          member_name: rshDetails.dataValues.trainer_name,
          from_date: rshDetails.dataValues.from_date,
          to_date: rshDetails.dataValues.to_date,
          amount: rshDetails.dataValues.amount_paid,
        },
        adminUser.dataValues.username
      );
    } else {
      payoutReversedAdminEmail(
        {
          member_name: rshDetails.dataValues.trainer_name,
          from_date: rshDetails.dataValues.from_date,
          to_date: rshDetails.dataValues.to_date,
          amount: rshDetails.dataValues.amount_paid,
          failure_reason: failureReason || 'Failed',
          status: payoutStatus,
        },
        adminUser.dataValues.username
      );
    }
  } catch (e) {}
};
