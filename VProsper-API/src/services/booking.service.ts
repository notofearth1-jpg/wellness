import { DEBUG_MODE, DEBUG_MODE_RECIPIENT, RANDOM_CODE } from './../config/env.var';
import { Op, QueryTypes, Sequelize, WhereOptions } from 'sequelize';
import dbContext from '../config/dbContext';
import Booking, { IBooking, IBookingInstance } from '../model/booking.model';
import Service, { IServiceInstance } from '../model/service.model';
import {
  BOOKING_DATE_TYPE,
  BOOKING_ALLOTMENT_PROGRESS_STATUS,
  BOOKING_QUEUE_STATUS,
  BOOKING_REFUND_STATUS,
  BOOKING_STATUS,
  DATE_DIFFERENCE_IN,
  PAYMENT_DESCRIPTION,
  PAYMENT_ENTITY_TYPE_ENUM,
  PROCESS_TYPE,
  STATIC_ROLE,
  SYSTEM_CONFIGURATION_KEYS,
  ZOOM_MEETING_TYPE,
  PAYMENT_TRANSACTION_STATUS,
  TAX_TRANSACTION_ENTITY_TYPE,
  TAX_COMPONENT,
} from '../utils/app-enumeration';
import {
  BOOKING_ALREADY_CANCELLED,
  BOOKING_OVERLAPPING_WITH_OTHER_BOOKINGS,
  DEFAULT_STATUS_CODE_CREATED,
  DEFAULT_STATUS_CODE_SUCCESS,
  DUPLICATE_BOOKING,
  INVALID_BOOKING_STATUS,
  INVALID_DATE_TYPE,
  MAXIMUM_LIMIT_EXCEEDED,
  NO_BOOKING_FOR_PROCESS,
  PAYMENT_TIME_LIMIT_EXCEEDED,
  PROCESS_ALREADY_RUNNING,
  RequireMessage,
  SELF_SCHEDULE_SERVICE_BOOKING_ERROR_MESSAGE,
  SLOT_CAPACITY_REACHED,
  TRAINER_NOT_AVAILABLE_FOR_ASSIGNMENT,
  UNABLE_TO_CANCEL_BOOKING,
  UNPROCESSABLE_ENTITY_CODE,
  failCreateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import {
  getLocalDateFromScheduleDateString,
  convertTo24HoursFormat,
  encryptData,
  fnDateDifference,
  formatReqDateStringToDbDate,
  generateRandomString,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  resUnknownError,
  getPaymentSummary,
  generateRandomNumber,
  addMinutesTo24HrsStringTime,
  sanitizeSearchText,
  getGstRateAmount,
  financial,
  clientEncryptData,
} from '../utils/shared-functions';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import { Request } from 'express';
import {
  DEFAULT_PAYMENT_CURRENCY,
  ZOOM_SERVER_ACCOUNT_ID,
  ZOOM_SERVER_CLIENT_ID,
  ZOOM_SERVER_CLIENT_SECRET,
  ZOOM_CREATE_MEETING_URL,
  ZOOM_OAUTH_URL,
} from '../config/env.var';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { generatePaymentOrder, generateRefund } from './payment.service';
import {
  BOOKING_SLOT_CONFLICT_ERROR_NAME,
  BOOKING_STATUS_LIST,
  GET_BOOKING_STATUS_LABEL_BY_STATUS_ID,
  MAXIMUM_FREE_BOOKING_LIMIT_EXCEEDED,
} from '../utils/app-constants';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import AppMedia, { EntityType } from '../model/app-media.model';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import BookingCancellationCharges from '../model/booking-cancellation-charges.model';
import axios from 'axios';
import Session from '../model/session.model';
import BookingAllotmentProgress from '../model/booking_allotment_progress.model';
import BookingQueue from '../model/booking_queue.model';
import { saveAssignTrainerJobSchduleLogs } from '../helpers/log.hepler';
import {
  bookingCancellationEmail,
  bookingConfirmationEmail,
  trainerSessionAssignmentEmail,
} from './email-notification.service';
import ServiceCourseContent from '../model/service-course-content.model';
import TrainerSlotBookingQueue, {
  ITrainerSlotBookingQueueInstance,
} from '../model/trainer_slot_booking_queue.model';
import {
  findTrainerSessionForBooking,
  getServiceBookingSlotByUser,
  ITrainerServiceBookingSlot,
} from './time-slot.service';
import PaymentTransaction from '../model/payment-transaction.model';
import TaxTransaction from '../model/tax-transaction.model';
import Address, { IAddressInstance } from '../model/address.model';
import State from '../model/state.model';
import MeetingDetails from '../model/meeting-details.model';

interface IOverAllBookingSpentDatavalues extends Omit<IOverAllBookingSpent, 'dataValues'> {
  overall_booking_spent: number;
}
interface IOverAllBookingSpent extends IBookingInstance {
  dataValues: IOverAllBookingSpentDatavalues;
}

interface IBookingSessionsToGenerate {
  p_id: number;
  p_booking_date: Date;
  p_service_id: number;
  p_schedule_time: string;
  p_schedule_date: string;
  p_service_title: string;
  session_slot_number: number;
  session_number: number;
}

interface IAvailableTraineForBookings {
  p_service_id: number;
  p_schedule_date: string;
  p_schedule_time: string;
  p_trainer_id: number | null;
  p_trainer_name: string | null;
  p_trainer_email: string | null;
}

interface ISession {
  service_id: number;
  schedule_time: string;
  schedule_date: string;
  service_title: string;
  session_number: number;
  trainer_id: number | null;
  trainer_name: string | null;
  trainer_email: string | null;
  booking_ids: number[];
}

interface IBookingAvailableSessionAndTrainer {
  booking_id: number | null;
  p_service_id: number;
  p_schedule_date: string;
  p_schedule_time: string;
  p_available_trainer_id: number | null;
  p_session_trainer_id: number | null;
  p_session_id: number | null;
  available_trainer_name: string;
  available_trainer_email: string;
  p_service_title: string;
}

interface IGenerateSession {
  schedule_date_time: Date;
  session_agenda: string;
  trainer_email: string;
}

interface ICreateZoomMeeting {
  start_time: Date;
  agenda: string;
  host: string;
}

interface IOfflineServiceTrainer {
  service_id: number;
  service_title: string;
  schedule_date: string;
  schedule_time: string;
  trainer_id: number;
  email: string;
}

export const bookingEndDateLiteral = Sequelize.literal(`(bookings.schedule_date + 
  (CASE 
    WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
    WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
    WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
    WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
  end))::DATE`);

export const bookingDateWithTimeLiteral =
  Sequelize.literal(`(bookings.schedule_date + (bookings.schedule_time || ' hour')::interval + (bookings.session_duration || ' minute')::interval +
            (CASE 
            WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
            WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
            WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
            WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
            end))`);

const validateAddBookingRequest = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (tokenRes.role_id !== STATIC_ROLE.Customer) {
      return resUnauthorizedAccess();
    }

    const { slot, date, service_id, slot_conflict_consent } = req.body;

    const serviceForBooking = await Service.findOne({
      where: {
        id: service_id,
        deleted: '0',
        is_active: '1',
        is_published: '1',
      },
    });

    if (!(serviceForBooking && serviceForBooking.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    const userRes = await AppUser.findOne({
      where: { id: tokenRes.id, role_id: STATIC_ROLE.Customer, deleted: '0' },
    });
    if (!(userRes && userRes.dataValues)) {
      return resNotFound({ message: notFoundMessage('User ') });
    }

    // VP-375 trainer can book the service which they are providing
    // const alternateUser = await AppUser.findOne({
    //   where: { role_id: STATIC_ROLE.Trainer, username: userRes.dataValues.username },
    // });

    // if (alternateUser && alternateUser.dataValues) {
    //   const serviceSchedule = await TrainerSchedule.findOne({
    //     where: {
    //       trainer_id: alternateUser.dataValues.id,
    //       service_id: serviceForBooking.dataValues.id,
    //       deleted: '0',
    //     },
    //   });

    //   if (serviceSchedule && serviceSchedule.dataValues) {
    //     return resError({
    //       code: UNPROCESSABLE_ENTITY_CODE,
    //       message: SELF_SCHEDULE_SERVICE_BOOKING_ERROR_MESSAGE,
    //     });
    //   }
    // }

    // VP-301 below funciton is not in use for find slots now scenario has changed
    // const timeSlots: { slots: string[] }[] = await dbContext.query(
    //   `select * FROM get_service_timeslots_for_booking(${service_id}, '${formatReqDateStringToDbDate(
    //     date
    //   )}')`,
    //   {
    //     type: QueryTypes.SELECT,
    //   }
    // );

    // if (!(timeSlots && timeSlots.length > 0 && timeSlots[0].slots.includes(slot))) {
    //   return resNotFound({ message: notFoundMessage('Time slot') });
    // }

    const findDuplicateBooking = await Booking.findOne({
      where: {
        user_id: tokenRes.id,
        service_id: service_id,
        schedule_time: convertTo24HoursFormat(slot) + ':00',
        schedule_date: formatReqDateStringToDbDate(date),
        booking_status: BOOKING_STATUS.BookingConfirmed,
      },
    });

    if (findDuplicateBooking && findDuplicateBooking.dataValues) {
      return resError({ message: DUPLICATE_BOOKING });
    }

    if (slot_conflict_consent !== '1') {
      const findOverlappingBookings = await Booking.findOne({
        include: {
          model: Service,
          attributes: [],
          as: 'service',
          include: [
            {
              model: IntervalUnitTypes,
              attributes: [],
              as: 'interval_unit_types',
            },
          ],
        },
        where: [
          Sequelize.where(Sequelize.literal(`'${formatReqDateStringToDbDate(date)}'`), {
            [Op.between]: [Sequelize.col('"bookings"."schedule_date"'), bookingEndDateLiteral],
          }),
          Sequelize.where(Sequelize.literal(`'${convertTo24HoursFormat(slot) + ':00'}'`), {
            [Op.between]: [
              Sequelize.literal(
                `"bookings"."schedule_time" - (INTERVAL '1 Min' * "bookings"."session_duration") + INTERVAL '1 Sec'`
              ),
              Sequelize.literal(
                `"bookings"."schedule_time" + (INTERVAL '1 Min' * "bookings"."session_duration") - INTERVAL '1 Sec'`
              ),
            ],
          }),
          {
            booking_status: BOOKING_STATUS.BookingConfirmed,
            user_id: tokenRes.id,
          },
        ],
      });

      if (findOverlappingBookings && findOverlappingBookings.dataValues) {
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: BOOKING_OVERLAPPING_WITH_OTHER_BOOKINGS,
          data: BOOKING_SLOT_CONFLICT_ERROR_NAME,
        });
      }
    }

    // VP-301 below funciton is not in use for find slots now scenario has changed
    // const openSlotRes: { open_slot_count: number }[] = await dbContext.query(
    //   `select * from open_slot_count(${service_id}, '${formatReqDateStringToDbDate(date)}', '${
    //     convertTo24HoursFormat(slot) + ':00'
    //   }')`,
    //   {
    //     type: QueryTypes.SELECT,
    //   }
    // );

    // if (!(openSlotRes.length > 0 && openSlotRes[0].open_slot_count > 0)) {
    //   return resError({
    //     code: UNPROCESSABLE_ENTITY_CODE,
    //     message: SLOT_CAPACITY_REACHED,
    //   });
    // }

    const sessionToBeAssign = await findTrainerSessionForBooking(
      serviceForBooking.dataValues.id,
      formatReqDateStringToDbDate(date),
      convertTo24HoursFormat(slot) + ':00',
      userRes.dataValues.id
    );

    if (sessionToBeAssign.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return sessionToBeAssign;
    }

    if (!sessionToBeAssign.data) {
      return resNotFound({ message: notFoundMessage('Session for assignment') });
    }

    const revenueSplitPercentageConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.RevenueSplitPercentage
    );
    if (!(revenueSplitPercentageConfig && revenueSplitPercentageConfig.dataValues)) {
      return resNotFound({ message: notFoundMessage('Revenue split percentage') });
    }

    let userBookingAddress: IAddressInstance | null = null;
    if (serviceForBooking.dataValues.is_offline === '1') {
      userBookingAddress = await Address.findOne({
        where: {
          app_user_id: userRes.dataValues.id,
          deleted: '0',
          is_default: '1',
        },
      });
      if (!(userBookingAddress && userBookingAddress.dataValues)) {
        return resNotFound({ message: notFoundMessage('Address') });
      }
    }

    return resSuccess({
      data: {
        revenueSplitPercentageConfig,
        serviceForBooking,
        sessionToBeAssign: sessionToBeAssign.data,
        userBookingAddress,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const addBooking = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const resValidateReq = await validateAddBookingRequest(req);
    if (resValidateReq.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resValidateReq;
    }

    const { slot, date, service_id } = req.body;
    const { revenueSplitPercentageConfig, serviceForBooking } = resValidateReq.data;
    const sessionToBeAssign: ITrainerServiceBookingSlot = resValidateReq.data.sessionToBeAssign;
    const userBookingAddress: IAddressInstance | null = resValidateReq.data.userBookingAddress;
    const bookingUser = await AppUser.findOne({
      where: {
        id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!(bookingUser && bookingUser.dataValues)) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    if (Number(serviceForBooking.dataValues.service_cost) === 0) {
      const resFreeBooking = await confirmFreeBooking(
        slot,
        date,
        serviceForBooking,
        tokenRes.id,
        sessionToBeAssign,
        userBookingAddress ? userBookingAddress.dataValues.id : null
      );
      return resFreeBooking;
    }

    const trn = await dbContext.transaction();

    try {
      const resPaymentSummary = await getPaymentSummary({
        cost: serviceForBooking.dataValues.service_cost,
        discount_cost: serviceForBooking.dataValues.service_discounted_price,
        user_id: tokenRes.id,
      });

      if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        await trn.rollback();
        return resPaymentSummary;
      }

      const {
        cost,
        discount_cost: discountCost,
        sale_cost: saleCost,
        transaction_charge: transactionCharge,
        tax,
        total_amount: totalAmount,
        tax_component_list: taxList,
      } = resPaymentSummary.data;

      const resCreateBooking = await Booking.create(
        {
          booking_date: getLocalDate(),
          schedule_time: convertTo24HoursFormat(slot) + ':00',
          service_id: service_id,
          service_cost: cost,
          service_discounted_price: discountCost ? discountCost : null,
          booking_status: BOOKING_STATUS.AwaitingConfirmation,
          revenue_split_percentage: Number(revenueSplitPercentageConfig.dataValues.config_value),
          schedule_date: formatReqDateStringToDbDate(date),
          transaction_charge: transactionCharge,
          paid_to_trainer: '0',
          user_id: tokenRes.id,
          ...(serviceForBooking.dataValues.is_offline === '1'
            ? { service_otp: DEBUG_MODE ? '6789' : generateRandomNumber(RANDOM_CODE) }
            : {}),
          is_peer_to_peer: serviceForBooking.dataValues.is_peer_to_peer,
          is_gender_specific: serviceForBooking.dataValues.is_gender_specific,
          service_duration: serviceForBooking.dataValues.service_duration,
          session_duration: serviceForBooking.dataValues.session_duration,
          is_offline: serviceForBooking.dataValues.is_offline,
          tax: tax,
          address_id: userBookingAddress ? userBookingAddress.dataValues.id : null,
        },
        { transaction: trn }
      );

      if (!resCreateBooking) {
        await trn.rollback();
        return resUnknownError({ message: failCreateMessage('Booking') });
      }

      const [resUpdateBooking] = await Booking.update(
        {
          booking_number: ('0'.repeat(10) + resCreateBooking.dataValues.id).slice(-10),
        },
        { where: { id: resCreateBooking.dataValues.id }, transaction: trn }
      );

      if (!resUpdateBooking) {
        await trn.rollback();
        return resUnknownError({ message: failCreateMessage('Booking') });
      }

      await TaxTransaction.bulkCreate(
        taxList.map(
          (taxComp: { tax_component: TAX_COMPONENT; tax_rate: any; tax_amount: any }) => ({
            ...taxComp,
            entity_type: TAX_TRANSACTION_ENTITY_TYPE.Booking,
            entity_record_id: resCreateBooking.dataValues.id,
          })
        ),
        { transaction: trn }
      );

      const resCreateTsbq = await TrainerSlotBookingQueue.create(
        {
          booking_id: resCreateBooking.dataValues.id,
          session_id: sessionToBeAssign.session_id,
          trainer_id: sessionToBeAssign.trainer_id,
          schedule_date: sessionToBeAssign.schedule_date,
          schedule_time: sessionToBeAssign.schedule_time,
          service_id: serviceForBooking.dataValues.id,
          created_date: getLocalDate(),
        },
        { transaction: trn }
      );

      if (!resCreateTsbq) {
        await trn.rollback();
        return resUnknownError({ message: failCreateMessage('Trainer slot booking queue') });
      }

      const resPaymentOrder = await generatePaymentOrder(
        {
          amount: totalAmount,
          entity_origin_id: serviceForBooking.dataValues.id,
          currency: DEFAULT_PAYMENT_CURRENCY,
          entity_record_id: resCreateBooking.dataValues.id,
          entity_type: PAYMENT_ENTITY_TYPE_ENUM.Booking,
          user_id: tokenRes.id,
        },
        trn
      );

      if (resPaymentOrder.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        await trn.rollback();
        return resPaymentOrder;
      }

      const encryptRes = await clientEncryptData(
        bookingUser.dataValues.username,
        req.headers?.['x-cck']
      );

      if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return encryptRes;
      }

      await trn.commit();
      return resSuccess({
        data: {
          order_id: resPaymentOrder.data.id,
          currency: DEFAULT_PAYMENT_CURRENCY,
          amount: totalAmount * 100,
          description: PAYMENT_DESCRIPTION.Booking,
          contact_number: encryptRes.data,
        },
      });
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

const confirmFreeBooking = async (
  slot: string,
  date: string,
  serviceForBooking: IServiceInstance,
  userId: number,
  sessionToBeAssign: ITrainerServiceBookingSlot,
  addressId: number | null
) => {
  const trn = await dbContext.transaction();
  try {
    const scheduleTime = convertTo24HoursFormat(slot) + ':00';
    const scheduleDate = formatReqDateStringToDbDate(date);
    let sessionId = null;
    if (sessionToBeAssign.session_id) {
      const findSession = await Session.findOne({
        where: { id: sessionToBeAssign.session_id, deleted: '0' },
        transaction: trn,
      });
      if (findSession && findSession.dataValues) {
        sessionId = findSession.dataValues.id;
      }
    }

    if (!sessionId) {
      const trainerUserInformation = await UserInformation.findOne({
        where: {
          app_user_id: sessionToBeAssign.trainer_id,
          deleted: '0',
        },
      });
      if (
        !(
          trainerUserInformation &&
          trainerUserInformation.dataValues &&
          trainerUserInformation.dataValues.email
        )
      ) {
        await trn.rollback();
        return resNotFound({ message: notFoundMessage('Trainer email') });
      }

      const resGenerateSession = await generateSession({
        schedule_date_time: new Date(`${scheduleDate}T${scheduleTime}`),
        session_agenda: serviceForBooking.dataValues.service_title,
        trainer_email: trainerUserInformation.dataValues.email,
      });

      if (resGenerateSession.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        await trn.rollback();
        return resGenerateSession;
      }

      const resSesssion = await Session.create(
        {
          schedule_date: scheduleDate,
          session_start_time: scheduleTime,
          session_end_time: addMinutesTo24HrsStringTime(
            scheduleTime,
            serviceForBooking.dataValues.session_duration
          ),
          session_code: encryptData(resGenerateSession.data.meeting_number.toString()),
          session_pwd: encryptData(resGenerateSession.data.password),
          join_url: resGenerateSession.data.link,
          service_id: serviceForBooking.dataValues.id,
          trainer_id: sessionToBeAssign.trainer_id,
          created_date: getLocalDate(),
          deleted: '0',
          is_peer_to_peer: serviceForBooking.dataValues.is_peer_to_peer,
          is_gender_specific: serviceForBooking.dataValues.is_gender_specific,
          service_duration: serviceForBooking.dataValues.service_duration,
          session_duration: serviceForBooking.dataValues.session_duration,
          is_offline: serviceForBooking.dataValues.is_offline,
        },
        { transaction: trn }
      );

      sessionId = resSesssion.dataValues.id;
    }

    const resCreateBooking = await Booking.create(
      {
        booking_date: getLocalDate(),
        schedule_time: scheduleTime,
        service_id: serviceForBooking.dataValues.id,
        service_cost: 0,
        booking_status: BOOKING_STATUS.BookingConfirmed,
        schedule_date: scheduleDate,
        paid_to_trainer: '0',
        user_id: userId,
        ...(serviceForBooking.dataValues.is_offline === '1'
          ? { service_otp: DEBUG_MODE ? '6789' : generateRandomNumber(RANDOM_CODE) }
          : {}),
        is_peer_to_peer: serviceForBooking.dataValues.is_peer_to_peer,
        is_gender_specific: serviceForBooking.dataValues.is_gender_specific,
        service_duration: serviceForBooking.dataValues.service_duration,
        session_duration: serviceForBooking.dataValues.session_duration,
        is_offline: serviceForBooking.dataValues.is_offline,
        trainer_id: sessionToBeAssign.trainer_id,
        session_id: sessionId,
        address_id: addressId,
      },
      { transaction: trn }
    );

    if (!resCreateBooking) {
      await trn.rollback();
      return resUnknownError({ message: failCreateMessage('Booking') });
    }

    const bookingNumber = ('0'.repeat(10) + resCreateBooking.dataValues.id).slice(-10);
    const [resUpdateBooking] = await Booking.update(
      {
        booking_number: bookingNumber,
      },
      { where: { id: resCreateBooking.dataValues.id }, transaction: trn }
    );

    if (!resUpdateBooking) {
      await trn.rollback();
      return resUnknownError({ message: failCreateMessage('Booking') });
    }

    try {
      const userInfo = await UserInformation.findOne({
        where: {
          app_user_id: userId,
        },
      });

      if (userInfo && userInfo.dataValues && userInfo.dataValues.email) {
        await bookingConfirmationEmail(
          {
            event_name: serviceForBooking.dataValues.service_title,
            service_title: serviceForBooking.dataValues.service_title,
            username: userInfo.dataValues.full_name,
            booking_number: bookingNumber,
            total_amount: 0,
            schedule_start_date: resCreateBooking.dataValues.schedule_date,
            schedule_start_time: resCreateBooking.dataValues.schedule_time,
          },
          userInfo.dataValues.email
        );
      }
    } catch (e) {}
    await trn.commit();
    return resSuccess();
  } catch (e) {
    await trn.rollback();
    throw e;
  }
};

const bookingStatusLabelLiteral = (statusFieldName: string) =>
  Sequelize.literal(
    `CASE ${statusFieldName} 
      WHEN ${BOOKING_STATUS.AwaitingConfirmation} THEN '${
      GET_BOOKING_STATUS_LABEL_BY_STATUS_ID[BOOKING_STATUS.AwaitingConfirmation]
    }'
      WHEN ${BOOKING_STATUS.BookingConfirmed} THEN '${
      GET_BOOKING_STATUS_LABEL_BY_STATUS_ID[BOOKING_STATUS.BookingConfirmed]
    }'
      WHEN ${BOOKING_STATUS.Cancelled} THEN '${
      GET_BOOKING_STATUS_LABEL_BY_STATUS_ID[BOOKING_STATUS.Cancelled]
    }'
      WHEN ${BOOKING_STATUS.Failed} THEN '${
      GET_BOOKING_STATUS_LABEL_BY_STATUS_ID[BOOKING_STATUS.Failed]
    }'
      ELSE 'Unknown' 
      END`
  );

export const getAllBookings = async (req: Request) => {
  try {
    let userId;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      userId = tokenRes.id;
    }

    const { orderBy, sortBy, up, fromDate, toDate, dateType } = req.query;
    const search = req.query.search as string;
    const status = req.query.status as string | undefined;
    let { perPageRows, currentPage } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    let data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'id',
    };

    const bookingsPaginationProps =
      up && up === 'true'
        ? null
        : { limit: data.perPageRows * 1, offset: (data.currentPage - 1) * data.perPageRows };

    if (
      status &&
      !status
        .split(',')
        .map(Number)
        .every((item) => BOOKING_STATUS_LIST.includes(item))
    ) {
      return resBadRequest({ message: INVALID_BOOKING_STATUS });
    }

    const statusFilterList = status ? status.split(',').map(Number) : null;

    if (
      dateType &&
      ![BOOKING_DATE_TYPE.BookingDate, BOOKING_DATE_TYPE.ScheduleDate].includes(Number(dateType))
    ) {
      return resBadRequest({ message: INVALID_DATE_TYPE });
    }

    if ((fromDate || toDate) && !dateType) {
      return resBadRequest({ message: RequireMessage('Date type') });
    }

    const bookingsWhere: WhereOptions = [
      userId ? { user_id: userId } : {},
      up && up === 'true'
        ? Sequelize.where(bookingDateWithTimeLiteral, { [Op.gt]: Sequelize.literal('Now()') })
        : {},
      fromDate && dateType
        ? {
            [Number(dateType) === BOOKING_DATE_TYPE.BookingDate ? 'booking_date' : 'schedule_date']:
              {
                [Op.gte]: fromDate,
              },
          }
        : {},
      toDate && dateType
        ? {
            [Number(dateType) === BOOKING_DATE_TYPE.BookingDate ? 'booking_date' : 'schedule_date']:
              {
                [Op.lte]:
                  toDate + (Number(dateType) === BOOKING_DATE_TYPE.BookingDate ? 'T23:59:59' : ''),
              },
          }
        : {},
      search
        ? {
            [Op.or]: [
              Sequelize.where(Sequelize.col('"user->UI"."full_name"'), {
                [Op.iLike]: `%${sanitizeSearchText(search)}%`,
              }),
              Sequelize.where(Sequelize.col('"trainer->UI"."full_name"'), {
                [Op.iLike]: `%${sanitizeSearchText(search)}%`,
              }),
              Sequelize.where(Sequelize.col('"service"."service_title"'), {
                [Op.iLike]: `%${sanitizeSearchText(search)}%`,
              }),
            ],
          }
        : {},
      statusFilterList
        ? {
            booking_status: { [Op.in]: statusFilterList },
          }
        : up && up === 'true'
        ? { booking_status: BOOKING_STATUS.BookingConfirmed }
        : {},
    ];

    const bookingsInclude = [
      {
        model: AppUser,
        attributes: [],
        as: 'user',
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
        ],
      },
      {
        model: AppUser,
        attributes: [],
        as: 'trainer',
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
          {
            model: MeetingDetails,
            as: 'MD',
            attributes: [],
          },
        ],
      },
      {
        model: Service,
        attributes: [],
        as: 'service',
        include: [
          {
            model: IntervalUnitTypes,
            attributes: [],
            as: 'interval_unit_types',
          },
        ],
      },
    ];

    const overallBookingSpent = await (<Promise<IOverAllBookingSpent | null>>Booking.findOne({
      where: [
        { booking_status: BOOKING_STATUS.BookingConfirmed },
        userId ? { user_id: userId } : {},
      ],
      attributes: [
        [
          Sequelize.literal(`SUM(COALESCE("service_discounted_price", "service_cost"))`),
          'overall_booking_spent',
        ],
      ],
    }));

    const bookingOrderWhenCondition = `WHEN bookings.booking_status=${BOOKING_STATUS.BookingConfirmed} 
      AND bookings.schedule_date + (bookings.schedule_time || ' hour')::interval + 
        (CASE 
          WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
          WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
          WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
          WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
        end)::interval > CURRENT_DATE`;
    const bookingOrderField = `bookings.schedule_date + (bookings.schedule_time || ' hour')::interval`;
    const bookingOrderByLiteral = Sequelize.literal(`
        CASE ${bookingOrderWhenCondition} THEN ${bookingOrderField} ELSE NULL END ASC,
        CASE ${bookingOrderWhenCondition} THEN NULL ELSE ${bookingOrderField} END DESC,
        bookings.booking_date DESC`);

    const bookings = await Booking.findAll({
      attributes: [
        'id',
        'booking_date',
        'schedule_time',
        [Sequelize.literal('schedule_date'), 'schedule_start_date'],
        [bookingEndDateLiteral, 'schedule_end_date'],
        'service_id',
        [Sequelize.literal('"service"."service_title"'), 'service_title'],
        [Sequelize.literal('"service"."is_offline"'), 'is_offline'],
        [Sequelize.literal('"service"."service_duration"'), 'service_duration'],
        [Sequelize.literal('"service->interval_unit_types"."id"'), 'interval_unit_type_id'],
        [Sequelize.literal('"service->interval_unit_types"."unit_type_text"'), 'unit_type_text'],
        [
          Sequelize.literal(
            `(SELECT media_url FROM app_media WHERE entity_record_id="service"."id" AND entity_type=${EntityType.Services} AND deleted='0' limit 1)`
          ),
          'service_media_url',
        ],
        'user_id',
        [Sequelize.literal('"user->UI"."full_name"'), 'user_name'],
        [Sequelize.literal('"trainer->MD"."meeting_link"'), 'meeting_link'],
        'trainer_id',
        [Sequelize.literal('"trainer->UI"."full_name"'), 'trainer_name'],
        'service_cost',
        'service_discounted_price',
        'booking_status',
        [bookingStatusLabelLiteral('booking_status'), 'booking_status_label'],
        'session_id',
        'booking_cancellation_date',
        'cancellation_reason',
        'booking_number',
      ],
      include: bookingsInclude,
      where: bookingsWhere,
      ...(bookingsPaginationProps ? bookingsPaginationProps : {}),
      order:
        tokenRes.role_id === STATIC_ROLE.Customer
          ? bookingOrderByLiteral
          : [[data.sortBy, data.orderBy]],
    });

    if (bookingsPaginationProps) {
      const totalItems = await Booking.count({
        where: bookingsWhere,
        include: bookingsInclude,
      });
      data.totalItems = Number(totalItems);
      data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));
    } else {
      data.totalItems = bookings.length;
      data.currentPage = 0;
      data.perPageRows = 0;
    }

    return resSuccess({
      data: {
        pagination: data,
        item: bookings,
        overall_booking_spent:
          overallBookingSpent && overallBookingSpent.dataValues.overall_booking_spent
            ? overallBookingSpent.dataValues.overall_booking_spent
            : 0,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const getBookingById = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const booking = await Booking.findOne({
      where: [
        {
          id: req.params.booking_id,
        },
        tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { user_id: tokenRes.id } : {},
      ],
      attributes: [
        'id',
        'booking_date',
        'schedule_date',
        'schedule_time',
        'service_cost',
        'service_id',
        'service_discounted_price',
        'booking_status',
        [bookingStatusLabelLiteral('booking_status'), 'booking_status_label'],
        'booking_cancellation_date',
        'cancellation_reason',
        'session_id',
        'booking_location_lat',
        'booking_location_long',
        'booking_address_id',
        'booking_number',
        'session_duration',
        'is_gender_specific',
        'is_peer_to_peer',
        'is_offline',
        [
          Sequelize.literal(
            `(select case when count(1) > 0 THEN '1' else '0' end from service_ratings where (bookings.schedule_date || 'T' || bookings.schedule_time)::timestamp < CURRENT_DATE and service_id = bookings.service_id and booking_id = bookings.id and user_id = ${tokenRes.id})`
          ),
          'feedback_given',
        ],
      ],
      include: [
        {
          model: Address,
          as: 'address',
          attributes: [
            'address_label',
            'address_line_1',
            'address_line_2',
            'address_line_3',
            'city',
            [Sequelize.literal('"address->state"."state_name"'), 'state_name'],
            'latitude',
            'longitude',
          ],
          include: [
            {
              model: State,
              as: 'state',
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          attributes: ['id', [Sequelize.literal('"user->UI"."full_name"'), 'user_name']],
          as: 'user',
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          attributes: [
            'id',
            [Sequelize.literal('"trainer->UI"."full_name"'), 'trainer_name'],
            [Sequelize.literal('"trainer->pp"."media_url"'), 'trainer_url'],
          ],
          as: 'trainer',
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
            {
              as: 'pp',
              model: AppMedia,
              attributes: [],
              where: {
                entity_type: EntityType.Profile,
                entity_record_id: { [Op.eq]: Sequelize.col('"trainer"."id"') },
                deleted: '0',
              },
              required: false,
            },
          ],
        },
        {
          model: Service,
          attributes: [
            'id',
            'service_title',
            'service_desc',
            'service_other_notes',
            'service_params',
            'service_pros',
            'service_precautions',
            'cancellation_cutoff_time_hours',
            'service_duration',
            'service_tags',
            [
              Sequelize.literal('"service->interval_unit_types"."unit_type_text"'),
              'unit_type_text',
            ],
          ],
          as: 'service',
          include: [
            {
              model: IntervalUnitTypes,
              attributes: [],
              as: 'interval_unit_types',
            },
            {
              required: false,
              model: AppMedia,
              attributes: ['media_type', 'media_url'],
              where: {
                entity_type: EntityType.Services,
                entity_record_id: { [Op.eq]: Sequelize.col('"service"."id"') },
                deleted: '0',
              },
            },
            {
              model: ServiceCourseContent,
              as: 'SCC',
              required: false,
              attributes: [
                'id',
                'content_title',
                'content_desc',
                'content_delivery_time',
                [
                  Sequelize.literal(`
                  (SELECT jsonb_agg(
                    jsonb_build_object('id', lc.id, 'title', lc.title)
                  )
                  FROM library_content lc
                  WHERE lc.id IN (
                    SELECT unnest(
                      STRING_TO_ARRAY(
                        REGEXP_REPLACE("service->SCC"."library_content"::text, '\\[|\\]', '', 'g'),
                        ','
                      )::integer[]
                    )
                  ))
                `),
                  'library_content',
                ],
                [
                  Sequelize.literal(`
                  (SELECT jsonb_agg(
                    jsonb_build_object('id', lc.id, 'title', lc.directory_name)
                  )
                  FROM library_directories lc
                  WHERE lc.id IN (
                    SELECT unnest(
                      STRING_TO_ARRAY(
                        REGEXP_REPLACE("service->SCC"."library_directory"::text, '\\[|\\]', '', 'g'),
                        ','
                      )::integer[]
                    )
                  ))
                `),
                  'library_directory',
                ],
              ],
              where: { deleted: '0', is_active: '1' },
            },
          ],
        },
      ],
    });

    if (!(booking && booking.dataValues)) {
      return resNotFound({ message: notFoundMessage('Booking') });
    }

    const cancellationCutoffHoursConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.CancellationCutoffHours
    );

    if (!(cancellationCutoffHoursConfig && cancellationCutoffHoursConfig.dataValues)) {
      return resNotFound({ message: 'Cancellation cutoff hours' });
    }

    const serviceFaqs = await dbContext.query(
      `select * FROM get_service_faqs(${booking.dataValues.service_id})`,
      {
        type: QueryTypes.SELECT,
      }
    );

    return resSuccess({
      data: {
        ...booking.dataValues,
        cancellation_cutoff_hours: cancellationCutoffHoursConfig.dataValues.config_value,
        service_faqs: serviceFaqs,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const getBookingCancellationRefundPercentage = async (
  bookingId: number,
  appUserId?: number
) => {
  try {
    const bookingToBeCancel = await Booking.findOne({
      where: { id: bookingId, ...(appUserId ? { user_id: appUserId } : {}) },
    });
    if (!(bookingToBeCancel && bookingToBeCancel)) {
      return resNotFound({ message: notFoundMessage('Booking') });
    }

    if (bookingToBeCancel.dataValues.booking_status === BOOKING_STATUS.Cancelled) {
      return resError({ message: BOOKING_ALREADY_CANCELLED, code: UNPROCESSABLE_ENTITY_CODE });
    }

    const bookingService = await Service.findOne({
      where: { id: bookingToBeCancel.dataValues.service_id },
    });

    if (!(bookingService && bookingService.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    let cancellationCutoffHours;
    if (bookingService.dataValues.cancellation_cutoff_time_hours) {
      cancellationCutoffHours = Number(bookingService.dataValues.cancellation_cutoff_time_hours);
    } else {
      const cancellationCutoffHoursConfig = await getSystemConfigurationValueByKey(
        SYSTEM_CONFIGURATION_KEYS.CancellationCutoffHours
      );

      if (!(cancellationCutoffHoursConfig && cancellationCutoffHoursConfig.dataValues)) {
        return resNotFound({ message: 'Cancellation cutoff hours' });
      }
      cancellationCutoffHours = Number(cancellationCutoffHoursConfig.dataValues.config_value);
    }

    const bookingScheduleDateTime = getLocalDateFromScheduleDateString(
      bookingToBeCancel.dataValues.schedule_date,
      bookingToBeCancel.dataValues.schedule_time
    );

    const remainingHoursToSchedule = fnDateDifference(
      getLocalDate(),
      bookingScheduleDateTime,
      DATE_DIFFERENCE_IN.Hours
    );

    if (remainingHoursToSchedule < cancellationCutoffHours) {
      return resError({ message: UNABLE_TO_CANCEL_BOOKING, code: UNPROCESSABLE_ENTITY_CODE });
    }

    const bookingCancellationCharge = await BookingCancellationCharges.findOne({
      order: [['cancellation_cutoff_hours', 'DESC']],
      where: [
        { is_active: '1', deleted: '0' },
        {
          [Op.and]: {
            cancellation_cutoff_hours: { [Op.lte]: remainingHoursToSchedule },
            [Op.or]: {
              service_id: bookingToBeCancel.dataValues.service_id,
              [Op.and]: {
                service_id: { [Op.is]: null },
                [Op.and]: Sequelize.literal(
                  `not exists (select 1 from booking_cancellation_charges where service_id=${bookingToBeCancel.dataValues.service_id} and is_active='1' and deleted='0')`
                ),
              },
            },
          },
        },
      ],
    });

    let refundPercentage = 100;
    if (!(bookingCancellationCharge && bookingCancellationCharge.dataValues)) {
      const getCancellationChargeForService = await BookingCancellationCharges.findOne({
        where: {
          service_id: { [Op.or]: [bookingToBeCancel.dataValues.service_id, null] },
          is_active: '1',
          deleted: '0',
        },
      });
      if (getCancellationChargeForService) {
        refundPercentage = 0;
      } else {
        refundPercentage = 100;
      }
    } else {
      refundPercentage = bookingCancellationCharge.dataValues.cancellation_refund_percentage;
    }
    return resSuccess({
      data: { refund_percentage: refundPercentage, booking: bookingToBeCancel },
    });
  } catch (e) {
    throw e;
  }
};

export const cancelBooking = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { cancellation_reason: cancellationReason } = req.body;

    const resRefundPercentage = await getBookingCancellationRefundPercentage(
      Number(req.params.booking_id),
      tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? tokenRes.id : undefined
    );

    if (resRefundPercentage.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resRefundPercentage;
    }

    const { refund_percentage: refundPercentage, booking: bookingToBeCancel } =
      resRefundPercentage.data;

    const serviceSaleCost =
      Number(bookingToBeCancel.dataValues.service_cost) === 0
        ? 0
        : bookingToBeCancel.dataValues.service_discounted_price
        ? Number(bookingToBeCancel.dataValues.service_discounted_price)
        : Number(bookingToBeCancel.dataValues.service_cost);

    let refundAmount =
      serviceSaleCost === 0 ? 0 : Number(((serviceSaleCost * refundPercentage) / 100).toFixed(2));

    if (refundAmount !== 0) {
      const resGstRate = await getGstRateAmount(
        tokenRes.id,
        refundAmount,
        bookingToBeCancel.dataValues.address_id
      );
      if (resGstRate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resGstRate;
      }
      const { cgstAmount, sgstAmount, igstAmount } = resGstRate.data;
      refundAmount = financial(
        refundAmount + (cgstAmount || 0) + (sgstAmount || 0) + (igstAmount || 0)
      );
    }

    const trn = await dbContext.transaction();
    try {
      if (refundAmount !== 0) {
        const resGenerateRefund = await generateRefund(
          {
            user_id: tokenRes.id,
            entity_record_id: bookingToBeCancel.dataValues.id,
            entity_type: PAYMENT_ENTITY_TYPE_ENUM.Booking,
            refund_amount: refundAmount,
            cancellation_charge: serviceSaleCost - refundAmount,
            refund_reason: cancellationReason,
          },
          trn
        );

        if (resGenerateRefund.code !== DEFAULT_STATUS_CODE_SUCCESS) {
          await trn.rollback();
          return resGenerateRefund;
        }
      }

      await Booking.update(
        {
          booking_cancellation_date: getLocalDate(),
          cancellation_reason: cancellationReason,
          booking_status: BOOKING_STATUS.Cancelled,
          ...(refundAmount !== 0 ? { refund_status: BOOKING_REFUND_STATUS.RefundInitiated } : {}),
        },
        { where: { id: bookingToBeCancel.dataValues.id }, transaction: trn }
      );

      if (bookingToBeCancel.dataValues.session_id) {
        if (bookingToBeCancel.dataValues.service_otp) {
          await Session.update(
            {
              deleted: '1',
              modified_by: tokenRes.id,
              modified_date: getLocalDate(),
            },
            { where: { id: bookingToBeCancel.dataValues.session_id }, transaction: trn }
          );
        } else {
          const sessionBooking = await Booking.findOne({
            where: {
              session_id: bookingToBeCancel.dataValues.session_id,
              booking_status: BOOKING_STATUS.BookingConfirmed,
            },
            transaction: trn,
          });
          if (!(sessionBooking && sessionBooking.dataValues)) {
            await Session.update(
              {
                deleted: '1',
                modified_by: tokenRes.id,
                modified_date: getLocalDate(),
              },
              { where: { id: bookingToBeCancel.dataValues.session_id }, transaction: trn }
            );
          }
        }
      }

      try {
        await emailBookingCancellation(bookingToBeCancel.dataValues.id, refundAmount);
      } catch (e) {}
      await trn.commit();
      return resSuccess();
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

const emailBookingCancellation = async (booking_id: number, refundAmount: number) => {
  const findBooking = await Booking.findOne({
    include: [
      {
        model: AppUser,
        as: 'user',
        attributes: [],
        include: [
          {
            model: UserInformation,
            attributes: [],
          },
        ],
      },
      {
        model: Service,
        as: 'service',
        attributes: [],
      },
    ],
    attributes: [
      'id',
      [Sequelize.literal(`"user->user_information"."full_name"`), 'username'],
      [Sequelize.literal(`"user->user_information"."email"`), 'user_email'],
      [Sequelize.literal(`"service"."service_title"`), 'service_title'],
    ],
    where: { id: booking_id },
  });
  interface IEmailBookings extends IBooking {
    username?: string;
    service_title?: string;
    user_email?: string;
  }

  let data: IEmailBookings | undefined = findBooking?.dataValues;

  if (data?.user_email) {
    await bookingCancellationEmail(
      {
        username: data.username ? data.username : '',
        service_title: data.service_title ? data.service_title : '',
        refund_amount: refundAmount,
      },
      !DEBUG_MODE ? data?.user_email : DEBUG_MODE_RECIPIENT
    );
  }
};

const getSessionConfigForProcess = async () => {
  const runningProcess = await BookingAllotmentProgress.findOne({
    where: { status: BOOKING_ALLOTMENT_PROGRESS_STATUS.Processing },
  });

  if (runningProcess && runningProcess.dataValues) {
    return resError({ message: PROCESS_ALREADY_RUNNING });
  }

  const resConfigSessionMax = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.SessionMax
  );

  if (!(resConfigSessionMax && resConfigSessionMax.dataValues)) {
    return resNotFound({ message: notFoundMessage('Sesssion max config') });
  }

  const resConfigSessionBuffer = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.SessionBuffer
  );
  if (!(resConfigSessionBuffer && resConfigSessionBuffer.dataValues)) {
    return resNotFound({ message: notFoundMessage('Sesssion buffer config') });
  }

  return resSuccess({
    data: {
      session_max: Number(resConfigSessionMax.dataValues.config_value),
      session_buffer: Number(resConfigSessionBuffer.dataValues.config_value),
    },
  });
};

export const assignTrainerToBookings = async () => {
  let bookingProcessRes;
  let totalProcessedBookingIds: number[] = [];
  let totalBookingIds: number[] = [];
  const assignmentStartTime = getLocalDate();
  let response;
  try {
    const sessionConfigRes = await getSessionConfigForProcess();
    if (sessionConfigRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      response = sessionConfigRes;
      return sessionConfigRes;
    }
    const { session_max: sessionMax, session_buffer: sessionBuffer } = sessionConfigRes.data;

    const bookingSessionToGenerate: IBookingSessionsToGenerate[] = await dbContext.query(
      `select * from get_booking_sessions_to_generate()`,
      {
        type: QueryTypes.SELECT,
      }
    );

    const availableTrinerForBookings: IAvailableTraineForBookings[] = await dbContext.query(
      `select * from get_available_trainer_for_bookings()`,
      {
        type: QueryTypes.SELECT,
      }
    );

    totalBookingIds = bookingSessionToGenerate.reduce<number[]>(
      (acc, cur) => [...acc, Number(cur.p_id)],
      []
    );
    bookingProcessRes = await BookingAllotmentProgress.create({
      process_date: getLocalDate(),
      no_of_bookings: totalBookingIds.length,
      status: BOOKING_ALLOTMENT_PROGRESS_STATUS.Processing,
      process_type: PROCESS_TYPE.BookingInitialSession,
    });

    let availableTrainerList = [...availableTrinerForBookings];
    let trainerIndex;
    let trainerForSession;
    const sessionGroupedObject = bookingSessionToGenerate.reduce<{
      [key: string]: ISession;
    }>((acc, row) => {
      if (!acc[row.session_number.toString()]) {
        trainerIndex = availableTrainerList.findIndex(
          (objTrainerAvail) =>
            objTrainerAvail.p_schedule_date === row.p_schedule_date &&
            objTrainerAvail.p_schedule_time === row.p_schedule_time &&
            objTrainerAvail.p_service_id === row.p_service_id
        );
        if (trainerIndex > -1) {
          trainerForSession = availableTrainerList.splice(trainerIndex, 1)[0];
        } else {
          trainerForSession = null;
        }

        acc[row.session_number.toString()] = {
          service_id: row.p_service_id,
          schedule_time: row.p_schedule_time,
          schedule_date: row.p_schedule_date,
          session_number: row.session_number,
          service_title: row.p_service_title,
          trainer_id: trainerForSession?.p_trainer_id || null,
          trainer_name: trainerForSession?.p_trainer_name || null,
          trainer_email: trainerForSession?.p_trainer_email || null,
          booking_ids: [],
        };
      }

      acc[row.session_number.toString()].booking_ids.push(row.p_id);
      return acc;
    }, {});

    let sessionList: ISession[] = [];
    let remainingBookingIds: number[] = [];
    for (const objSession of Object.values(sessionGroupedObject)) {
      if (objSession.booking_ids.length < sessionMax - sessionBuffer || !objSession.trainer_id) {
        remainingBookingIds = objSession.booking_ids;
        while (remainingBookingIds.length !== 0) {
          const bufferSession = sessionList.find(
            (sessionItem) =>
              sessionItem.schedule_date === objSession.schedule_date &&
              sessionItem.schedule_time === objSession.schedule_time &&
              sessionItem.service_id === objSession.service_id &&
              sessionItem.trainer_id &&
              sessionItem.booking_ids.length < sessionMax
          );
          if (bufferSession) {
            sessionList = sessionList.map((objItem) => {
              if (objItem.session_number === bufferSession.session_number) {
                return {
                  ...objItem,
                  booking_ids: [
                    ...objItem.booking_ids,
                    ...remainingBookingIds.splice(0, sessionMax - objItem.booking_ids.length),
                  ],
                };
              }
              return objItem;
            });
          } else {
            break;
          }
        }
        if (remainingBookingIds.length > 0) {
          sessionList.push({ ...objSession, booking_ids: remainingBookingIds });
        }
      } else {
        sessionList.push(objSession);
      }
    }
    let scheduleDateTime;
    try {
      for (const session of sessionList) {
        if (!session.trainer_id || !session.trainer_name) {
          continue;
        }
        scheduleDateTime = new Date(`${session.schedule_date}T${session.schedule_time}`);
        const sessionService = await Service.findOne({ where: { id: session.service_id } });
        if (!(sessionService && sessionService.dataValues)) {
          continue;
        }

        const resGenerateSession = await generateSession({
          schedule_date_time: scheduleDateTime,
          session_agenda: session.service_title,
          trainer_email: session.trainer_email as string,
        });

        if (resGenerateSession.code !== DEFAULT_STATUS_CODE_SUCCESS) {
          continue;
        }

        const trn = await dbContext.transaction();
        try {
          const resSesssion = await Session.create(
            {
              schedule_date: session.schedule_date,
              session_start_time: session.schedule_time,
              session_end_time: addMinutesTo24HrsStringTime(
                session.schedule_time,
                sessionService.dataValues.session_duration
              ),
              session_code: encryptData(resGenerateSession.data.meeting_number.toString()),
              session_pwd: encryptData(resGenerateSession.data.password),
              join_url: resGenerateSession.data.link,
              service_id: session.service_id,
              trainer_id: session.trainer_id,
              created_date: getLocalDate(),
              deleted: '0',
              is_peer_to_peer: sessionService.dataValues.is_peer_to_peer,
              is_gender_specific: sessionService.dataValues.is_gender_specific,
              service_duration: sessionService.dataValues.service_duration,
              session_duration: sessionService.dataValues.session_duration,
              is_offline: sessionService.dataValues.is_offline,
            },
            { transaction: trn }
          );

          await Booking.update(
            {
              session_id: resSesssion.dataValues.id,
              trainer_id: session.trainer_id,
            },
            { where: { id: { [Op.in]: session.booking_ids } }, transaction: trn }
          );

          totalProcessedBookingIds = [...totalProcessedBookingIds, ...session.booking_ids];
          await trn.commit();
          await sendBookingsEmail(
            session.trainer_name,
            session.trainer_email,
            session.trainer_name,
            session.schedule_date,
            session.schedule_time
          );
        } catch (e) {
          await trn.rollback();
          throw e;
        }
      }
    } catch (e) {
      throw e;
    }

    response = resSuccess();
    return response;
  } catch (e) {
    response = e;
    throw e;
  } finally {
    if (bookingProcessRes) {
      await BookingAllotmentProgress.update(
        {
          total_processed: totalProcessedBookingIds.length,
          total_unprocessed: totalBookingIds.length - totalProcessedBookingIds.length,
          status: BOOKING_ALLOTMENT_PROGRESS_STATUS.Processed,
        },
        { where: { id: bookingProcessRes.dataValues.id } }
      );

      await BookingQueue.bulkCreate(
        totalBookingIds
          .filter((id) => !totalProcessedBookingIds.includes(id))
          .map((id) => ({
            booking_id: id,
            status: BOOKING_QUEUE_STATUS.Pending,
          }))
      );
    }

    saveAssignTrainerJobSchduleLogs({
      start_time: assignmentStartTime,
      end_time: getLocalDate(),
      total_bookings: totalBookingIds,
      process_id: bookingProcessRes?.dataValues.id,
      response: response,
      action: 'assignTrainerToBookings',
    });
  }
};

const sendBookingsEmail = async (
  trainer_name: string,
  trainer_email: string | null,
  service_title: string,
  schedule_start_date: string,
  schedule_start_time: string
) => {
  if (trainer_email)
    await trainerSessionAssignmentEmail(
      {
        trainer_name: trainer_name,
        service_title: service_title,
        schedule_start_date: schedule_start_date,
        schedule_start_time: schedule_start_time,
      },
      !DEBUG_MODE ? trainer_email : DEBUG_MODE_RECIPIENT
    );
};

export const runtimeTrainerAssignmentToBookings = async () => {
  let bookingProcessRes;
  let totalProcessedBookingIds: number[] = [];
  let totalBookingIds: number[] = [];
  let assignmentStartTime = getLocalDate();
  let response;
  try {
    const sessionConfigRes = await getSessionConfigForProcess();
    if (sessionConfigRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      response = sessionConfigRes;
      return sessionConfigRes;
    }
    const { session_max: sessionMax, session_buffer: sessionBuffer } = sessionConfigRes.data;

    const bookingQueueRes = await BookingQueue.findAll();
    if (bookingQueueRes.length === 0) {
      return resSuccess({ message: NO_BOOKING_FOR_PROCESS });
    }
    totalBookingIds = bookingQueueRes.reduce<number[]>(
      (acc, cur) => [...acc, cur.dataValues.booking_id],
      []
    );
    bookingProcessRes = await BookingAllotmentProgress.create({
      process_date: getLocalDate(),
      no_of_bookings: totalBookingIds.length,
      status: BOOKING_ALLOTMENT_PROGRESS_STATUS.Processing,
      process_type: PROCESS_TYPE.BookingQueueSession,
    });

    for (const bookingId of totalBookingIds) {
      const bookingToBeAssigned = await Booking.findOne({
        where: { id: bookingId },
      });

      if (!(bookingToBeAssigned && bookingToBeAssigned.dataValues)) {
        continue;
      }

      if (
        [BOOKING_STATUS.Cancelled, BOOKING_STATUS.Failed].includes(
          bookingToBeAssigned.dataValues.booking_status
        )
      ) {
        totalProcessedBookingIds.push(bookingId);
        continue;
      }

      const availableSessionAndTrainer: IBookingAvailableSessionAndTrainer[] =
        await dbContext.query(
          `select * from get_available_session_and_trainer_by_booking_id(${bookingId})`,
          {
            type: QueryTypes.SELECT,
          }
        );

      let sessionMemeberCountObject: { [key: string]: number } = {};
      availableSessionAndTrainer.forEach((obj) => {
        if (obj.p_session_id) {
          sessionMemeberCountObject[obj.p_session_id] =
            (sessionMemeberCountObject[obj.p_session_id] || 0) + 1;
        }
      });

      let availableBufferedSessionId: number | undefined = undefined;
      for (const keySessionId in sessionMemeberCountObject) {
        if (sessionMemeberCountObject[keySessionId] < sessionMax - sessionBuffer) {
          availableBufferedSessionId = Number(keySessionId);
          break;
        }
      }

      if (!availableBufferedSessionId) {
        for (const keySessionId in sessionMemeberCountObject) {
          if (sessionMemeberCountObject[keySessionId] < sessionMax) {
            availableBufferedSessionId = Number(keySessionId);
            break;
          }
        }
      }

      if (availableBufferedSessionId) {
        await Booking.update(
          {
            session_id: availableBufferedSessionId,
            trainer_id: availableSessionAndTrainer.find(
              (obj) => obj.p_session_id == availableBufferedSessionId
            )?.p_session_trainer_id,
          },
          { where: { id: bookingId } }
        );

        totalProcessedBookingIds.push(bookingId);
      } else {
        const availableTrainer = availableSessionAndTrainer.find(
          (obj) => obj.p_available_trainer_id && !obj.p_session_id
        );
        if (availableTrainer) {
          const sessionService = await Service.findOne({
            where: { id: availableTrainer.p_service_id },
          });
          if (!(sessionService && sessionService.dataValues)) {
            continue;
          }

          const scheduleDateTime = new Date(
            `${availableTrainer.p_schedule_date}T${availableTrainer.p_schedule_time}`
          );
          const resGenerateSession = await generateSession({
            schedule_date_time: scheduleDateTime,
            session_agenda: availableTrainer.p_service_title,
            trainer_email: availableTrainer.available_trainer_email as string,
          });

          if (resGenerateSession.code !== DEFAULT_STATUS_CODE_SUCCESS) {
            continue;
          }

          const trn = await dbContext.transaction();
          try {
            const resSesssion = await Session.create(
              {
                schedule_date: availableTrainer.p_schedule_date,
                session_start_time: availableTrainer.p_schedule_time,
                session_end_time: addMinutesTo24HrsStringTime(
                  availableTrainer.p_schedule_time,
                  sessionService.dataValues.session_duration
                ),
                session_code: encryptData(resGenerateSession.data.meeting_number.toString()),
                session_pwd: encryptData(resGenerateSession.data.password),
                join_url: resGenerateSession.data.link,
                service_id: availableTrainer.p_service_id,
                trainer_id: availableTrainer.p_available_trainer_id as number,
                created_date: getLocalDate(),
                deleted: '0',
                is_peer_to_peer: sessionService.dataValues.is_peer_to_peer,
                is_gender_specific: sessionService.dataValues.is_gender_specific,
                service_duration: sessionService.dataValues.service_duration,
                session_duration: sessionService.dataValues.session_duration,
                is_offline: sessionService.dataValues.is_offline,
              },
              { transaction: trn }
            );

            await Booking.update(
              {
                session_id: resSesssion.dataValues.id,
                trainer_id: availableTrainer.p_available_trainer_id,
              },
              { where: { id: bookingId }, transaction: trn }
            );

            totalProcessedBookingIds = [...totalProcessedBookingIds, bookingId];
            await trn.commit();
            await sendBookingsEmail(
              availableTrainer.available_trainer_name,
              availableTrainer.available_trainer_email,
              availableTrainer.p_service_title,
              availableTrainer.p_schedule_date,
              availableTrainer.p_schedule_time
            );
          } catch (e) {
            await trn.rollback();
            throw e;
          }
        }
      }
    }

    response = resSuccess();
    return response;
  } catch (e) {
    response = e;
    throw e;
  } finally {
    if (bookingProcessRes) {
      await BookingAllotmentProgress.update(
        {
          total_processed: totalProcessedBookingIds.length,
          total_unprocessed: totalBookingIds.length - totalProcessedBookingIds.length,
          status: BOOKING_ALLOTMENT_PROGRESS_STATUS.Processed,
        },
        { where: { id: bookingProcessRes.dataValues.id } }
      );

      await BookingQueue.destroy({
        where: { booking_id: { [Op.in]: totalProcessedBookingIds } },
      });
    }

    saveAssignTrainerJobSchduleLogs({
      start_time: assignmentStartTime,
      end_time: getLocalDate(),
      total_bookings: totalBookingIds,
      process_id: bookingProcessRes?.dataValues.id,
      response: response,
      action: 'runtimeTrainerAssignmentToBookings',
    });
  }
};

export const assignTrainerToOfflineBookingService = async (bookingId: number) => {
  try {
    const availableTrainers: IOfflineServiceTrainer[] = await dbContext.query(
      `select * from get_available_trainer_for_offline_booking_service(${bookingId})`,
      {
        type: QueryTypes.SELECT,
      }
    );

    if (availableTrainers.length === 0) {
      return resError({
        message: TRAINER_NOT_AVAILABLE_FOR_ASSIGNMENT,
        code: UNPROCESSABLE_ENTITY_CODE,
      });
    }

    const sessionService = await Service.findOne({
      where: { id: availableTrainers[0].service_id },
    });
    if (!(sessionService && sessionService.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    const trn = await dbContext.transaction();
    try {
      const resSesssion = await Session.create(
        {
          schedule_date: availableTrainers[0].schedule_date,
          session_start_time: availableTrainers[0].schedule_time,
          session_end_time: addMinutesTo24HrsStringTime(
            availableTrainers[0].schedule_time,
            sessionService.dataValues.session_duration
          ),
          service_id: availableTrainers[0].service_id,
          trainer_id: availableTrainers[0].trainer_id,
          created_date: getLocalDate(),
          deleted: '0',
          is_peer_to_peer: sessionService.dataValues.is_peer_to_peer,
          is_gender_specific: sessionService.dataValues.is_gender_specific,
          service_duration: sessionService.dataValues.service_duration,
          session_duration: sessionService.dataValues.session_duration,
          is_offline: sessionService.dataValues.is_offline,
        },
        { transaction: trn }
      );

      await Booking.update(
        {
          session_id: resSesssion.dataValues.id,
          trainer_id: availableTrainers[0].trainer_id,
        },
        { where: { id: bookingId }, transaction: trn }
      );

      await trn.commit();
    } catch (e) {
      await trn.rollback();
      throw e;
    }
    return resSuccess();
  } catch (e) {
    throw e;
  }
};

interface IBookingQueueToBeConfirm extends ITrainerSlotBookingQueueInstance {
  dataValues: {
    service_title: string;
    trainer_email: string;
    is_peer_to_peer: '1' | '0';
    is_gender_specific: '1' | '0';
    service_duration: number;
    session_duration: number;
    is_offline: '0' | '1';
  } & ITrainerSlotBookingQueueInstance['dataValues'];
}

export const confirmTrainerSlotBookingQueue = async (bookingId: number) => {
  const trn = await dbContext.transaction();
  try {
    const bookingQueueToBeConfirm = await (<Promise<IBookingQueueToBeConfirm>>(
      TrainerSlotBookingQueue.findOne({
        where: { booking_id: bookingId },
        transaction: trn,
        attributes: [
          'id',
          'booking_id',
          'trainer_id',
          'session_id',
          'service_id',
          'schedule_date',
          'schedule_time',
          [Sequelize.literal('service.service_title'), 'service_title'],
          [Sequelize.literal('booking.is_peer_to_peer'), 'is_peer_to_peer'],
          [Sequelize.literal('booking.is_gender_specific'), 'is_gender_specific'],
          [Sequelize.literal('booking.service_duration'), 'service_duration'],
          [Sequelize.literal('booking.session_duration'), 'session_duration'],
          [Sequelize.literal('booking.is_offline'), 'is_offline'],
          [Sequelize.literal('trainer_ui.email'), 'trainer_email'],
        ],
        include: [
          {
            model: Service,
            as: 'service',
            attributes: [],
          },
          {
            model: Booking,
            as: 'booking',
            attributes: [],
          },
          {
            model: UserInformation,
            as: 'trainer_ui',
            attributes: [],
          },
        ],
      })
    ));
    if (!(bookingQueueToBeConfirm && bookingQueueToBeConfirm.dataValues)) {
      await trn.rollback();
      return resNotFound({ message: notFoundMessage('Trainer slot booking queue') });
    }

    let isSessionDeleted = false;
    if (bookingQueueToBeConfirm.dataValues.session_id) {
      const findSession = await Session.findOne({
        where: { id: bookingQueueToBeConfirm.dataValues.session_id, deleted: '0' },
        transaction: trn,
      });
      if (!(findSession && findSession.dataValues)) {
        isSessionDeleted = true;
      }
    }

    if (bookingQueueToBeConfirm.dataValues.session_id && !isSessionDeleted) {
      await Booking.update(
        {
          trainer_id: bookingQueueToBeConfirm.dataValues.trainer_id,
          session_id: bookingQueueToBeConfirm.dataValues.session_id,
        },
        { where: { id: bookingId }, transaction: trn }
      );
    } else {
      const resGenerateSession = await generateSession({
        schedule_date_time: new Date(
          `${bookingQueueToBeConfirm.dataValues.schedule_date}T${bookingQueueToBeConfirm.dataValues.schedule_time}`
        ),
        session_agenda: bookingQueueToBeConfirm.dataValues.service_title,
        trainer_email: bookingQueueToBeConfirm.dataValues.trainer_email,
      });

      if (resGenerateSession.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        await trn.rollback();
        return resGenerateSession;
      }

      const resSesssion = await Session.create(
        {
          schedule_date: bookingQueueToBeConfirm.dataValues.schedule_date,
          session_start_time: bookingQueueToBeConfirm.dataValues.schedule_time,
          session_end_time: addMinutesTo24HrsStringTime(
            bookingQueueToBeConfirm.dataValues.schedule_time,
            bookingQueueToBeConfirm.dataValues.session_duration
          ),
          session_code: encryptData(resGenerateSession.data.meeting_number.toString()),
          session_pwd: encryptData(resGenerateSession.data.password),
          join_url: resGenerateSession.data.link,
          service_id: bookingQueueToBeConfirm.dataValues.service_id,
          trainer_id: bookingQueueToBeConfirm.dataValues.trainer_id,
          created_date: getLocalDate(),
          deleted: '0',
          is_peer_to_peer: bookingQueueToBeConfirm.dataValues.is_peer_to_peer,
          is_gender_specific: bookingQueueToBeConfirm.dataValues.is_gender_specific,
          service_duration: bookingQueueToBeConfirm.dataValues.service_duration,
          session_duration: bookingQueueToBeConfirm.dataValues.session_duration,
          is_offline: bookingQueueToBeConfirm.dataValues.is_offline,
        },
        { transaction: trn }
      );

      await Booking.update(
        {
          trainer_id: bookingQueueToBeConfirm.dataValues.trainer_id,
          session_id: resSesssion.dataValues.id,
        },
        { where: { id: bookingId }, transaction: trn }
      );

      await TrainerSlotBookingQueue.update(
        {
          session_id: resSesssion.dataValues.id,
        },
        {
          where: {
            trainer_id: bookingQueueToBeConfirm.dataValues.trainer_id,
            schedule_date: bookingQueueToBeConfirm.dataValues.schedule_date,
            schedule_time: bookingQueueToBeConfirm.dataValues.schedule_time,
            service_id: bookingQueueToBeConfirm.dataValues.service_id,
          },
          transaction: trn,
        }
      );
    }

    await TrainerSlotBookingQueue.destroy({
      where: {
        id: bookingQueueToBeConfirm.dataValues.id,
      },
      transaction: trn,
    });

    await trn.commit();
    return resSuccess();
  } catch (e) {
    await trn.rollback();
    throw e;
  }
};

const generateSession = async (args: IGenerateSession) => {
  // Returned dummy success as meeeting creation API limit reached
  // TODO: Uncomment below code when has meeting creation request buffer again
  // return resSuccess({
  //   data: {
  //     meeting_number: 'dummy',
  //     password: 'dummy',
  //     link: 'dummy',
  //   },
  // });

  const {
    schedule_date_time: scheduleDateTime,
    session_agenda: sessionAgenda,
    trainer_email: trainerEmail,
  } = args;
  try {
    const resMeeting = await createZoomMeeting({
      start_time: scheduleDateTime,
      agenda: sessionAgenda,
      host: trainerEmail,
    });
    if (resMeeting.code === DEFAULT_STATUS_CODE_SUCCESS) {
      const meetingData = resMeeting.data;
      return resSuccess({
        data: {
          meeting_number: meetingData.id,
          password: meetingData.password,
          link: meetingData.join_url,
        },
      });
    }
    return resMeeting;
  } catch (e) {
    throw e;
  }
};

const createZoomMeeting = async (args: ICreateZoomMeeting) => {
  const { start_time: startTime, agenda, host } = args;
  try {
    const resOAuth = await axios.post(
      ZOOM_OAUTH_URL,
      { grant_type: 'account_credentials', account_id: ZOOM_SERVER_ACCOUNT_ID },
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        auth: { username: ZOOM_SERVER_CLIENT_ID, password: ZOOM_SERVER_CLIENT_SECRET },
      }
    );

    if (resOAuth.status === DEFAULT_STATUS_CODE_SUCCESS && resOAuth.data.access_token) {
      const resCreateMeeting = await axios.post(
        ZOOM_CREATE_MEETING_URL,
        {
          agenda: agenda,
          password: generateRandomString(6),
          type: ZOOM_MEETING_TYPE.Schedule,
          timezone: 'IN',
          start_time: startTime,
          meeting_authentication: true,
          settings: {
            // Removed as getting error for host
            // TODO: Check which user we can set as host
            // alternative_hosts: host,
          },
        },
        { headers: { Authorization: `Bearer ${resOAuth.data.access_token}` } }
      );

      if (resCreateMeeting.status === DEFAULT_STATUS_CODE_CREATED) {
        return resSuccess({ data: resCreateMeeting.data });
      }
      return resUnknownError({ data: resCreateMeeting });
    }
    return resUnknownError({ data: resOAuth });
  } catch (e) {
    throw e;
  }
};

export const getGrievanceBookings = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var bookings = await dbContext.query(`select * FROM get_grievance_bookings(${tokenRes.id})`, {
      type: QueryTypes.SELECT,
    });
    return resSuccess({
      data: bookings,
    });
  } catch (error) {
    throw error;
  }
};

export const getBookingCancellationCharge = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const resRefundPercentage = await getBookingCancellationRefundPercentage(
      Number(req.params.booking_id),
      tokenRes.id
    );

    if (resRefundPercentage.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resRefundPercentage;
    }

    const { refund_percentage: refundPercentage, booking: bookingToBeCancel } =
      resRefundPercentage.data;

    const bookingServiceAmount = Number(
      bookingToBeCancel.dataValues.service_discounted_price
        ? Number(bookingToBeCancel.dataValues.service_discounted_price)
        : Number(bookingToBeCancel.dataValues.service_cost)
    );

    const totalAmountPaid =
      bookingServiceAmount +
      Number(
        bookingToBeCancel.dataValues.transaction_charge
          ? bookingToBeCancel.dataValues.transaction_charge
          : 0
      );

    const resGstRate = await getGstRateAmount(
      tokenRes.id,
      (bookingServiceAmount * refundPercentage) / 100,
      bookingToBeCancel.dataValues.address_id
    );
    if (resGstRate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resGstRate;
    }
    const { cgstAmount, sgstAmount, igstAmount } = resGstRate.data;

    const taxAmount = (cgstAmount || 0) + (sgstAmount || 0) + (igstAmount || 0);

    return resSuccess({
      data: {
        refund_percentage: refundPercentage,
        refundable_amount: Number(
          ((bookingServiceAmount * refundPercentage) / 100 + taxAmount).toFixed(2)
        ),
        service_cost: bookingToBeCancel.dataValues.id,
        service_discounted_price: bookingToBeCancel.dataValues.service_discounted_price
          ? Number(bookingToBeCancel.dataValues.service_discounted_price)
          : null,
        transaction_charge: bookingToBeCancel.dataValues.transaction_charge
          ? Number(bookingToBeCancel.dataValues.transaction_charge)
          : null,
        total_amount_paid: totalAmountPaid,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const handleReservedSlotPaymentTimeLimit = async () => {
  try {
    const trn = await dbContext.transaction();
    try {
      const paymentTimeLimitConfig = await getSystemConfigurationValueByKey(
        SYSTEM_CONFIGURATION_KEYS.PaymentTimeLimit
      );
      if (!(paymentTimeLimitConfig && paymentTimeLimitConfig.dataValues)) {
        return resNotFound({ message: notFoundMessage('Payment time limit config') });
      }

      const reservedSlotBooking = await TrainerSlotBookingQueue.findAll({
        where: {
          created_date: {
            [Op.lt]: Sequelize.literal(
              `NOW() - INTERVAL '${paymentTimeLimitConfig.dataValues.config_value} Mins'`
            ),
          },
        },
        transaction: trn,
      });

      if (reservedSlotBooking.length > 0) {
        await Booking.update(
          {
            booking_status: BOOKING_STATUS.Failed,
            cancellation_reason: PAYMENT_TIME_LIMIT_EXCEEDED,
          },
          {
            where: {
              id: { [Op.in]: reservedSlotBooking.map((slot) => slot.dataValues.booking_id) },
            },
            transaction: trn,
          }
        );

        await PaymentTransaction.update(
          {
            payment_transaction_status: PAYMENT_TRANSACTION_STATUS.Failed,
            is_failed_by_job: '1',
          },
          {
            where: {
              entity_record_id: {
                [Op.in]: reservedSlotBooking.map((slot) => slot.dataValues.booking_id),
              },
              entity_type: PAYMENT_ENTITY_TYPE_ENUM.Booking,
            },
            transaction: trn,
          }
        );

        await PaymentTransaction.update(
          {
            payment_failed_reason: PAYMENT_TIME_LIMIT_EXCEEDED,
          },
          {
            where: {
              entity_record_id: {
                [Op.in]: reservedSlotBooking.map((slot) => slot.dataValues.booking_id),
              },
              entity_type: PAYMENT_ENTITY_TYPE_ENUM.Booking,
              payment_failed_reason: { [Op.is]: null },
            },
            transaction: trn,
          }
        );

        await TrainerSlotBookingQueue.destroy({
          where: {
            id: {
              [Op.in]: reservedSlotBooking.map((slot) => slot.dataValues.id),
            },
          },
          transaction: trn,
        });
      }

      await trn.commit();
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

export const checkFreeServiceBookingAttemptsByUser = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { service_id } = req.body;

    const existingUser = await AppUser.findOne({
      where: {
        id: tokenRes.id,
        is_active: '1',
        deleted: '0',
      },
    });

    if (!existingUser) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    const findAllUsers = await AppUser.findAll({
      where: {
        username: existingUser.dataValues.username,
      },
    });

    const userIds = findAllUsers.map((user) => user.id);

    const getAllServiceBooking = await Booking.findAll({
      where: {
        service_id: service_id,
        user_id: {
          [Op.in]: userIds,
        },
        booking_status: BOOKING_STATUS.BookingConfirmed,
      },
    });

    const findService = await Service.findOne({
      where: {
        id: service_id,
        deleted: '0',
      },
    });

    if (!(findService && findService.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    if (!findService.dataValues.free_attempt) {
      return resNotFound({ message: notFoundMessage('Free Attempt') });
    }

    if (getAllServiceBooking.length >= findService.dataValues.free_attempt) {
      return resError({
        message: MAXIMUM_LIMIT_EXCEEDED,
        data: MAXIMUM_FREE_BOOKING_LIMIT_EXCEEDED,
      });
    }

    return resSuccess();
  } catch (error) {
    throw error;
  }
};
