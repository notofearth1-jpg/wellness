import { Request } from 'express';
import {
  addMinutesTo24HrsStringTime,
  convertTo12HoursFormat,
  convertTo24HoursFormat,
  convertToReadableTime,
  getDbFormattedDate,
  getLocalDate,
  getLocalDateFromScheduleDateString,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
} from '../utils/shared-functions';
import { Op, QueryTypes, Sequelize, where } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  SERVICE_HAS_BOOKING,
  SERVICE_HAS_SESSION,
  SERVICE_IS_NOT_PUBLISHED,
  createMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import TimeSlot from '../model/time-slot.model';
import {
  BOOKING_STATUS,
  DAY_MAP,
  GENDER_IDENTITY_ID,
  SERVICE_FOR_GENDER,
  STATIC_ROLE,
  SYSTEM_CONFIGURATION_KEYS,
} from '../utils/app-enumeration';
import dbContext from '../config/dbContext';
import Service, { IServiceInstance } from '../model/service.model';
import { BOOKING_DISPLAY_DATE_RANGE, SLOT_DAYS_LIST } from '../utils/app-constants';
import AppUser, { AppUserInstance } from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import TrainerSchedule, { ITrainerScheduleInstance } from '../model/trainer-schedule.model';
import Session, { ISessionInstance } from '../model/session.model';
import TrainerScheduleSlot, {
  TrainerScheduleSlotInstance,
} from '../model/trainer-schedule-slot.model';
import TrainerSlotBookingQueue, {
  ITrainerSlotBookingQueueInstance,
} from '../model/trainer_slot_booking_queue.model';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import TrainerPreferredLocations from '../model/trainer-preferred-locations.model';
import City from '../model/cite.model';
import Address from '../model/address.model';
import Booking, { IBookingInstance } from '../model/booking.model';
import { checkCanServiceUpdate } from './services.service';
import TrainerInformation from '../model/trainer-information.model';

interface ISessionsWithCountInstance extends ISessionInstance {
  dataValues: { member_count: number } & ISessionInstance['dataValues'];
}

interface IUserForBooking extends AppUserInstance {
  dataValues: { gender_id: number } & AppUserInstance['dataValues'];
}

interface ITrainerSbqWithBooking extends ITrainerSlotBookingQueueInstance {
  dataValues: {
    trainer_id: number;
    session_id: number;
    schedule_date: string;
    schedule_time: string;
    session_duration: number;
    service_duration: number;
  } & ITrainerSlotBookingQueueInstance['dataValues'];
}

interface IBDSTrainerSchedule {
  id: number;
  trainer_id: number;
  tss: { id: number; available_day: keyof typeof DAY_MAP; available_slot: string }[];
}

interface IBDSTrainerScheduleValues extends ITrainerScheduleInstance {
  dataValues: {
    id: number;
    trainer_id: number;
    TSS: {
      dataValues: {
        id: number;
        available_day: string;
        available_slot: string;
      } & TrainerScheduleSlotInstance['dataValues'];
    }[];
  } & ITrainerScheduleInstance['dataValues'];
}

interface IOvelappingPayload {
  trainer_id: number;
  slot: {
    start_date: string;
    start_time: string;
    end_time: string;
    session_dates: string[];
  }[];
}

interface IDateTimeOvelappingPayload {
  start_time: string;
  end_time: string;
  date: string;
}

export interface ITrainerServiceBookingSlot {
  trainer_id: number;
  session_id: number | null;
  schedule_date: string;
  schedule_time: string;
  member_count: number;
}

interface ITrainerScheduleRange {
  trainer_id: number;
  slot: {
    start_date: string;
    start_time: string;
    end_time: string;
    session_dates: string[];
  }[];
}

interface ITrainerUserProfile extends AppUserInstance {
  dataValues: {
    user_id: number;
    trainer_id: number;
  } & AppUserInstance['dataValues'];
}

export const createServiceTimeSlot = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { service_id, slot, is_active } = req.body;

    const existingTimeSlot = await TimeSlot.findOne({
      where: {
        service_id: service_id,
        deleted: {
          [Op.eq]: '0',
        },
      },
    });

    if (existingTimeSlot) {
      // VP-404 now can update some fields which are not create any issue if we change
      // const canUpdate = await checkCanServiceUpdate(service_id);
      // if (canUpdate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      //   return canUpdate;
      // }
      const [update] = await TimeSlot.update(
        {
          slot: slot || existingTimeSlot.slot,
          is_active: is_active || existingTimeSlot.is_active,
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        {
          where: {
            service_id: service_id,
          },
        }
      );
      if (update === 1) {
        // If at least one row was affected (updated), return success
        const updatedTimeSlot = await TimeSlot.findOne({
          where: {
            service_id: service_id,
            deleted: {
              [Op.eq]: '0',
            },
          },
        });
        return resSuccess({
          message: updateMessage('Time Slot'),
          data: updatedTimeSlot,
        });
      } else {
        return resError({
          message: failUpdatedMessage('Time Slot'),
        });
      }
    } else {
      const createTimeSlot = await TimeSlot.create({
        service_id: service_id || '',
        slot: slot || [],
        is_active: is_active || '',
        created_by: tokenRes.role_id,
        created_date: getLocalDate(),
      });

      return resSuccess({
        message: createMessage('Slot'),
        data: createTimeSlot,
      });
    }
  } catch (error) {
    throw error;
  }
};

export const getAllServiceTimeSlot = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var { perPageRows, currentPage, is_active, orderBy, sortBy, query } = req.query;
    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const totalItems = await (<any>TimeSlot.count(<any>{
      where: [
        {
          deleted: {
            [Op.eq]: '0',
          },
        },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
      ],
    }));

    data.totalItems = Number(totalItems);

    const findTimeSlot = await TimeSlot.findAll({
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: [
        {
          deleted: {
            [Op.eq]: '0',
          },
        },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findTimeSlot },
    });
  } catch (e) {
    throw e;
  }
};

export const getServiceTimeSlotById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const serviceId = req.params.id; // Assuming 'id' is the parameter in the request

    const findServiceTimeSlot = await TimeSlot.findOne({
      where: {
        service_id: {
          [Op.eq]: serviceId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findServiceTimeSlot) {
      return resNotFound({ message: notFoundMessage('TimeSlot') });
    }

    const incompleteSession = await Session.findOne({
      where: [
        {
          service_id: serviceId,
          deleted: '0',
        },
        Sequelize.literal(
          `now() < schedule_date + (interval '1 days' * (service_duration - 1)) + session_end_time`
        ),
      ],
    });

    return resSuccess({
      data: {
        ...findServiceTimeSlot.dataValues,
        has_incomplete_session: incompleteSession && incompleteSession.dataValues ? '1' : '0',
      },
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getTimeSlotsForServiceBooking = async (req: Request) => {
  try {
    if (!req.query.service_id) {
      return resBadRequest({ message: RequireMessage('Service id') });
    }

    if (!req.query.date) {
      return resBadRequest({ message: RequireMessage('Date') });
    }

    const timeSlots: { slots: string[] }[] = await dbContext.query(
      `select * FROM get_service_timeslots_for_booking(${req.query.service_id}, '${req.query.date}')`,
      {
        type: QueryTypes.SELECT,
      }
    );

    return resSuccess({ data: timeSlots && timeSlots.length > 0 ? timeSlots[0].slots : [] });
  } catch (e) {
    throw e;
  }
};

export const getAvailableBookingDatesForService = async (req: Request) => {
  try {
    return getServiceBookingSlot(req);
    // VP-301
    // await getServiceBookingSlot(req);
    // if (!req.query.service_id) {
    //   return resBadRequest({ message: RequireMessage('Service id') });
    // }

    // if (!req.query.start_date) {
    //   return resBadRequest({ message: RequireMessage('Start date') });
    // }

    // if (!req.query.end_date) {
    //   return resBadRequest({ message: RequireMessage('End date') });
    // }

    // const datesForServiceBooking: { schedule_date: string }[] = await dbContext.query(
    //   `select * FROM get_schedule_between_dates_for_service(${req.query.service_id}, '${req.query.start_date}', '${req.query.end_date}')`,
    //   {
    //     type: QueryTypes.SELECT,
    //   }
    // );

    // return resSuccess({
    //   data: datesForServiceBooking.map((value) => value.schedule_date),
    // });

    // ---------------------------
    // ---------------------------
    // ---------------------------
    // ---------------------------

    // Do not remove below commented code
    // Below logic generate 7 dates for service slot days based on given date from params

    // let serviceId;
    // if (!req.query.service_id) {
    //   return resBadRequest({ message: RequireMessage('Service id') });
    // }
    // serviceId = Number(req.query.service_id);

    // const serviceForDate = await Service.findOne({
    //   where: { id: serviceId, deleted: '0' },
    // });
    // if (!serviceForDate) {
    //   return resNotFound({ message: NOT_FOUND });
    // }

    // if (
    //   !(serviceForDate.dataValues.is_published === '1' && serviceForDate.dataValues.publish_date)
    // ) {
    //   return resBadRequest({ message: SERVICE_IS_NOT_PUBLISHED });
    // }

    // const slotDays = serviceForDate.dataValues.service_days as SLOT_DAYS[];
    // const slotsFromSunday = [
    //   SLOT_DAYS_LIST[SLOT_DAYS_LIST.length - 1],
    //   ...SLOT_DAYS_LIST.slice(0, SLOT_DAYS_LIST.length - 1),
    // ];
    // const validDays = slotDays.map((day: SLOT_DAYS) => slotsFromSunday.indexOf(day));
    // let datesForServiceBooking = [];
    // const currentDateTime = new Date(getLocalDate().toISOString().split('T')[0]);
    // if (req.query.past !== '1') {
    //   let fromDate;
    //   if (req.query.date) {
    //     fromDate = new Date(req.query.date as string);
    //     fromDate.setDate(fromDate.getDate() + 1);
    //   } else {
    //     fromDate = new Date(currentDateTime);
    //   }

    //   if (
    //     fromDate.getTime() <=
    //     new Date(serviceForDate.dataValues.publish_date.toISOString().split('T')[0]).getTime()
    //   ) {
    //     fromDate = new Date(serviceForDate.dataValues.publish_date.toISOString().split('T')[0]);
    //   }

    //   while (datesForServiceBooking.length < BOOKING_DISPLAY_DATE_RANGE) {
    //     if (validDays.includes(fromDate.getDay())) {
    //       datesForServiceBooking.push(fromDate.toISOString().split('T')[0]);
    //     }
    //     fromDate.setDate(fromDate.getDate() + 1);
    //   }
    // } else {
    //   let toDate;
    //   if (req.query.date) {
    //     toDate = new Date(req.query.date as string);
    //     toDate.setDate(toDate.getDate() - 1);
    //   } else if (
    //     new Date(currentDateTime).getTime() <
    //     new Date(serviceForDate.dataValues.publish_date.toISOString().split('T')[0]).getTime()
    //   ) {
    //     toDate = new Date(serviceForDate.dataValues.publish_date.toISOString().split('T')[0]);
    //   } else {
    //     toDate = new Date(currentDateTime);
    //   }

    //   while (datesForServiceBooking.length < BOOKING_DISPLAY_DATE_RANGE) {
    //     if (
    //       toDate.getTime() < new Date(serviceForDate.dataValues.publish_date).getTime() ||
    //       toDate.getTime() < currentDateTime.getTime()
    //     ) {
    //       break;
    //     }
    //     if (validDays.includes(toDate.getDay())) {
    //       datesForServiceBooking.push(toDate.toISOString().split('T')[0]);
    //     }
    //     toDate.setDate(toDate.getDate() - 1);
    //   }
    //   datesForServiceBooking = datesForServiceBooking.reverse();

    //   if (datesForServiceBooking.length < BOOKING_DISPLAY_DATE_RANGE) {
    //     datesForServiceBooking = [];
    //     let currentDate = new Date(currentDateTime);
    //     while (datesForServiceBooking.length < BOOKING_DISPLAY_DATE_RANGE) {
    //       if (validDays.includes(currentDate.getDay())) {
    //         datesForServiceBooking.push(currentDate.toISOString().split('T')[0]);
    //       }
    //       currentDate.setDate(currentDate.getDate() + 1);
    //     }
    //   }
    // }

    // let firstDate;
    // const currentStartDate =
    //   currentDateTime.getTime() < new Date(serviceForDate.dataValues.publish_date).getTime()
    //     ? new Date(serviceForDate.dataValues.publish_date)
    //     : currentDateTime;

    // while (true) {
    //   if (validDays.includes(currentStartDate.getDay())) {
    //     firstDate = currentStartDate.toISOString().split('T')[0];
    //     break;
    //   }
    //   currentStartDate.setDate(currentStartDate.getDate() + 1);
    // }
    // return resSuccess({
    //   data: {
    //     dates: datesForServiceBooking,
    //     has_past_dates: !datesForServiceBooking.includes(firstDate),
    //   },
    // });
  } catch (e) {
    throw e;
  }
};

export const findTrainerSessionForBooking = async (
  serviceId: number,
  scheduleDate: string,
  scheduleTime: string,
  userId: number
) => {
  try {
    const resBookingSlot = await getServiceBookingSlotByUser(serviceId, userId);
    if (resBookingSlot.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resBookingSlot;
    }
    let serviceSlot = resBookingSlot.data as ITrainerServiceBookingSlot[];
    const availableTrainerForSlot = serviceSlot.filter(
      (objSlot) => objSlot.schedule_date === scheduleDate && objSlot.schedule_time === scheduleTime
    );

    if (availableTrainerForSlot.length === 0) {
      return resNotFound({ message: notFoundMessage('Booking slot') });
    }

    const findTrainerSequence = await TrainerSchedule.findAll({
      where: {
        trainer_id: { [Op.in]: availableTrainerForSlot.map((obj) => obj.trainer_id) },
        service_id: serviceId,
      },
      include: {
        model: TrainerInformation,
        as: 'TI',
        where: { deleted: '0' },
      },
      order: [
        [Sequelize.col('TI.is_marketing_partner'), 'desc'],
        [Sequelize.col('trainer_schedule.created_date'), 'asc'],
      ],
    });

    if (findTrainerSequence.length === 0) {
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    const trainerIdWithSequence = findTrainerSequence
      .map((obj) => obj.dataValues.trainer_id)
      .filter((tId, index, arr) => arr.indexOf(tId) === index);

    let maxSessionMember: number | null = null;
    let bufferSessionMember: number | null = null;
    const resConfigSessionMax = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.SessionMax
    );
    if (!(resConfigSessionMax && resConfigSessionMax.dataValues)) {
      return resNotFound({ message: notFoundMessage('Sesssion max config') });
    }
    maxSessionMember = Number(resConfigSessionMax.dataValues.config_value);

    const resConfigSessionBuffer = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.SessionBuffer
    );
    if (!(resConfigSessionBuffer && resConfigSessionBuffer.dataValues)) {
      return resNotFound({ message: notFoundMessage('Sesssion buffer config') });
    }
    bufferSessionMember = Number(resConfigSessionBuffer.dataValues.config_value);

    const sesseionToBeAssigned = findTrainerToBeAssigned(
      trainerIdWithSequence,
      availableTrainerForSlot,
      getLocalDate().toISOString().split('T')[0] === scheduleDate,
      maxSessionMember - bufferSessionMember
    );
    if (sesseionToBeAssigned) {
      return resSuccess({
        data: sesseionToBeAssigned,
      });
    }

    return resSuccess({ data: null });
  } catch (e) {
    throw e;
  }
};

const findTrainerToBeAssigned = (
  trainerIdSequence: number[],
  assignableServiceSlot: ITrainerServiceBookingSlot[],
  isSessionPriority: boolean,
  cutOffMember: number
) => {
  const trainerWithBufferSlotSessions = assignableServiceSlot.filter(
    (obj) => obj.session_id && obj.member_count >= cutOffMember
  );
  const trainerWithEmptySlotSessions = assignableServiceSlot.filter(
    (obj) => obj.session_id && obj.member_count < cutOffMember
  );
  const trainerWithoutSessions = assignableServiceSlot.filter((obj) => !obj.session_id);

  if (trainerWithEmptySlotSessions.length !== 0) {
    for (const tId of trainerIdSequence) {
      const sessionToBeAssign = trainerWithEmptySlotSessions.find(
        (objSession) => objSession.trainer_id === tId
      );
      if (sessionToBeAssign) {
        return sessionToBeAssign;
      }
    }
  }

  if (
    [...(isSessionPriority ? trainerWithBufferSlotSessions : trainerWithoutSessions)].length !== 0
  ) {
    for (const tId of trainerIdSequence) {
      const sessionToBeAssign = [
        ...(isSessionPriority ? trainerWithBufferSlotSessions : trainerWithoutSessions),
      ].find((objSession) => objSession.trainer_id === tId);
      if (sessionToBeAssign) {
        return sessionToBeAssign;
      }
    }
  }

  if (
    [...(isSessionPriority ? trainerWithoutSessions : trainerWithBufferSlotSessions)].length !== 0
  ) {
    for (const tId of trainerIdSequence) {
      const sessionToBeAssign = [
        ...(isSessionPriority ? trainerWithoutSessions : trainerWithBufferSlotSessions),
      ].find((objSession) => objSession.trainer_id === tId);
      if (sessionToBeAssign) {
        return sessionToBeAssign;
      }
    }
  }
  return null;
};

export const getServiceBookingSlot = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!req.query.service_id) {
      return resBadRequest({ message: RequireMessage('Service id') });
    }
    const serviceId = Number(req.query.service_id);
    const resBookingSlot = await getServiceBookingSlotByUser(serviceId, tokenRes.id);
    if (resBookingSlot.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resBookingSlot;
    }
    let serviceSlot = resBookingSlot.data as ITrainerServiceBookingSlot[];
    serviceSlot = serviceSlot.filter(
      (objSlot, index, arr) =>
        arr.findIndex(
          (objIndex) =>
            objIndex.schedule_time === objSlot.schedule_time &&
            objIndex.schedule_date === objSlot.schedule_date
        ) === index
    );

    const groupedScheduleSlot = serviceSlot.reduce<{ [key: string]: string[] }>((acc, cur) => {
      if (acc[cur.schedule_date]) {
        acc[cur.schedule_date].push(convertTo12HoursFormat(cur.schedule_time));
      } else {
        acc[cur.schedule_date] = [convertTo12HoursFormat(cur.schedule_time)];
      }
      return acc;
    }, {});

    let groupedSlotList = [];
    for (const key in groupedScheduleSlot) {
      groupedSlotList.push({ schedule_date: key, schedule_time: groupedScheduleSlot[key] });
    }

    groupedSlotList.sort(
      (a, b) => new Date(a.schedule_date).getTime() - new Date(b.schedule_date).getTime()
    );

    return resSuccess({
      data: groupedSlotList,
    });
  } catch (e) {
    throw e;
  }
};

export const getServiceBookingSlotByUser = async (serviceId: number, userId: number) => {
  try {
    // Finding initial necessary information
    const resSchedule = await fetchInitialScheduleDetails({
      user_id: userId,
      service_id: Number(serviceId),
    });
    if (resSchedule.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resSchedule;
    }

    const {
      userTrainerId,
      userForBooking,
      serviceForBooking,
      trainerSchedules,
      availableTrainerSession,
      trainerSBQueue,
      trainerBookings,
    } = resSchedule.data as {
      userTrainerId: number | null;
      userForBooking: { gender_id: number; id: number };
      serviceForBooking: IServiceInstance['dataValues'];
      availableTrainerSession: { trainer_id: number; sessions: ISessionInstance['dataValues'][] }[];
      trainerSchedules: IBDSTrainerSchedule[];
      trainerSBQueue: { trainer_id: number; sessions: ITrainerSbqWithBooking['dataValues'][] }[];
      trainerBookings: { trainer_id: number; sessions: IBookingInstance['dataValues'][] }[];
    };

    // generating trainer schedule ranges by service duration and session duration
    // generating all the dates which may have sessions if trainer get assigned for the service
    const resTrainerScheduleRange = await generateTrainerScheduleRange(
      trainerSchedules,
      serviceForBooking.service_duration,
      serviceForBooking.session_duration
    );
    if (resTrainerScheduleRange.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resTrainerScheduleRange;
    }
    const trainerScheduleRange = resTrainerScheduleRange.data as ITrainerScheduleRange[];

    // modyfing the session object and generating all the dates which may have sessions
    const trainerSessionRange = availableTrainerSession.map((objTrainerSession) => ({
      trainer_id: objTrainerSession.trainer_id,
      slot: objTrainerSession.sessions.map((objSession) => ({
        start_date: objSession.schedule_date,
        start_time: objSession.session_start_time,
        end_time: objSession.session_end_time,
        session_dates: generateDateSeries(objSession.schedule_date, objSession.service_duration),
      })),
    }));

    // modyfing the trainer slot booking queue object and generating all the dates which may have sessions
    const trainerSbqRange = trainerSBQueue.map((objTrainerSession) => ({
      trainer_id: objTrainerSession.trainer_id,
      slot: objTrainerSession.sessions.map((objSession) => ({
        start_date: objSession.schedule_date,
        start_time: objSession.schedule_time,
        end_time: addMinutesTo24HrsStringTime(
          objSession.schedule_time,
          objSession.session_duration
        ),
        session_dates: generateDateSeries(objSession.schedule_date, objSession.service_duration),
      })),
    }));

    // modyfing the session object and generating all the dates which may have bookings
    const trainerBookingRange = trainerBookings.map((objTrainerBooking) => ({
      trainer_id: objTrainerBooking.trainer_id,
      slot: objTrainerBooking.sessions.map((objBooking) => ({
        start_date: objBooking.schedule_date,
        start_time: objBooking.schedule_time,
        end_time: addMinutesTo24HrsStringTime(
          objBooking.schedule_time,
          objBooking.session_duration
        ),
        session_dates: generateDateSeries(objBooking.schedule_date, objBooking.service_duration),
      })),
    }));

    // removing overlapping slot from the trainer schedule range which are conflicted with the trainer session and trainer slot booking
    const openServiceBookingSlot = removeOverlapping(
      trainerScheduleRange,
      trainerSessionRange,
      trainerSbqRange,
      trainerBookingRange
    );

    // Finding the open slots from sessions and slot booking queue
    // Get sessions which is not full yet and get slot booking queue which is not converted into session yet
    let openSlots = await getOpenSlotFromSessionAndSbQueue(
      serviceForBooking,
      userForBooking.gender_id,
      userTrainerId
    );

    if (openSlots.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return openSlots;
    }

    // combining all of the slot in one
    // trainer schedule + sessions + slot booking queue
    let finalSlotList: ITrainerServiceBookingSlot[] = openSlots.data;
    for (const objOSBS of openServiceBookingSlot) {
      for (const objTrainerSlot of objOSBS.slot) {
        finalSlotList.push({
          trainer_id: objOSBS.trainer_id,
          session_id: null,
          schedule_date: objTrainerSlot.start_date,
          schedule_time:
            objTrainerSlot.start_time.length === 8
              ? objTrainerSlot.start_time
              : objTrainerSlot.start_time + ':00',
          member_count: 0,
        });
      }
    }

    if (userTrainerId) {
      finalSlotList = finalSlotList.filter((schedule) => schedule.trainer_id !== userTrainerId);
      finalSlotList = await removeOverlappingForSelfSession(
        finalSlotList,
        serviceForBooking.service_duration,
        serviceForBooking.session_duration,
        userTrainerId
      );
    }

    finalSlotList = finalSlotList.filter((schedule) => {
      let scheduleDateTime = getLocalDateFromScheduleDateString(
        schedule.schedule_date,
        schedule.schedule_time
      );
      return scheduleDateTime >= getLocalDate();
    });
    return resSuccess({ data: finalSlotList });
  } catch (e) {
    throw e;
  }
};

// Fetching the initial schedule details for slot generation
// offlineTrainerId: trainer for offline service which are from same city as booking user
// userForBooking: user who is going to do bookings
// serviceForBooking: service for which need to generate slot
// trainerSchedules: trainer schedule for the service
// availableTrainerSession: available session of the trainer for given service
// trainerSBQueue: avaialble slot booking queue of the service
// trainerBookings: finding the all the slot on which trainer has purchase bookings by altertnate user profile
const fetchInitialScheduleDetails = async (payload: { user_id: number; service_id: number }) => {
  try {
    const { user_id: userId, service_id: serviceId } = payload;
    const userForBooking = await (<Promise<IUserForBooking>>AppUser.findOne({
      where: { id: userId, deleted: '0' },
      include: { model: UserInformation, as: 'UI', attributes: [] },
      attributes: [[Sequelize.literal('"UI"."gender_id"'), 'gender_id'], 'id', 'username'],
    }));

    const userTrainerProfile = await AppUser.findOne({
      where: {
        username: userForBooking.dataValues.username,
        role_id: STATIC_ROLE.Trainer,
        deleted: '0',
      },
    });

    let userTrainerId = null;
    if (userTrainerProfile && userTrainerProfile.dataValues) {
      userTrainerId = userTrainerProfile.dataValues.id;
    }
    // Service for gender. Only selected gender can apply for this service
    const serviceForBooking = await Service.findOne({
      where: {
        id: serviceId,
        deleted: '0',
        is_active: '1',
        is_published: '1',
        publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
        service_for_gender: {
          [Op.in]: [
            SERVICE_FOR_GENDER.Both,
            userForBooking.dataValues.gender_id === GENDER_IDENTITY_ID.Male
              ? SERVICE_FOR_GENDER.Male
              : SERVICE_FOR_GENDER.Female,
          ],
        },
      },
    });

    if (!(serviceForBooking && serviceForBooking.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    // Find offline trainer which has same preferred location as user default address
    let offlineTrainerIds: number[] = [];
    if (serviceForBooking.dataValues.is_offline === '1') {
      const userDefaultAddress = await Address.findOne({
        where: {
          app_user_id: userForBooking.dataValues.id,
          deleted: '0',
          is_default: '1',
        },
      });
      if (!(userDefaultAddress && userDefaultAddress.dataValues)) {
        return resNotFound({ message: notFoundMessage('Default address') });
      }

      const trainerLoactionByCity = await TrainerPreferredLocations.findAll({
        where: { deleted: '0', is_active: '1', is_default: '1' },
        include: {
          model: City,
          as: 'CT',
          where: {
            state_id: userDefaultAddress.dataValues.state_id,
            city_name: { [Op.iLike]: userDefaultAddress.dataValues.city },
          },
        },
      });

      offlineTrainerIds = trainerLoactionByCity.map(
        (objLocation) => objLocation.dataValues.user_id
      );
    }

    // Find all the trainer schedules for the service
    const trainerSchedules = await (<Promise<IBDSTrainerScheduleValues[]>>TrainerSchedule.findAll({
      where: [
        {
          is_available: '1',
          deleted: '0',
          service_id: serviceForBooking.dataValues.id,
        },
        serviceForBooking.dataValues.is_offline === '1'
          ? { trainer_id: { [Op.in]: offlineTrainerIds } }
          : {},
      ],
      include: [
        {
          model: TrainerScheduleSlot,
          as: 'TSS',
          where: { deleted: '0' },
        },
        {
          attributes: [],
          model: AppUser,
          as: 'trainer',
          where: [
            { deleted: '0', is_active: '1' },
            userTrainerId ? { id: { [Op.ne]: userTrainerId } } : {},
          ],
        },
        {
          attributes: [],
          model: UserInformation,
          as: 'TUI',
          where: [
            { deleted: '0' },
            serviceForBooking.dataValues.is_gender_specific === '1'
              ? { gender_id: userForBooking.dataValues.gender_id }
              : {},
          ],
        },
      ],
    }));

    // Find all the running and upcomning session of the tranier so we can check overlapping and remvoe conflicted slot
    // Group all the session by trainer id
    const availableTrainerSession = await Session.findAll({
      where: [
        {
          trainer_id: {
            [Op.in]: trainerSchedules.map((ts) => ts.dataValues.trainer_id),
          },
          deleted: '0',
        },
        Sequelize.literal(
          `NOW() < "sessions"."schedule_date" + ((INTERVAL '1 days') * ("sessions"."service_duration" - 1)) + "sessions"."session_start_time" + ((INTERVAL '1 minutes') * ("sessions"."session_duration"))`
        ),
      ],
    });

    const groupedSession = availableTrainerSession.reduce<{
      [key: number]: ISessionInstance['dataValues'][];
    }>((acc, cur, index, arr) => {
      if (!acc[cur.dataValues.trainer_id]) {
        acc[cur.dataValues.trainer_id] = [cur.dataValues];
      } else {
        acc[cur.dataValues.trainer_id].push(cur.dataValues);
      }

      return acc;
    }, {});

    const trainerWiseSessionGroup = [];
    for (const key in groupedSession) {
      trainerWiseSessionGroup.push({ trainer_id: Number(key), sessions: groupedSession[key] });
    }

    // Find all the slot booking queue of the tranier so we can check overlapping and remvoe conflicted slot
    // Group all the slot booking queue by trainer id
    const trainerSBQueue = await (<Promise<ITrainerSbqWithBooking[]>>(
      TrainerSlotBookingQueue.findAll({
        attributes: [
          'trainer_id',
          'session_id',
          'schedule_date',
          'schedule_time',
          [Sequelize.literal('booking.service_duration'), 'service_duration'],
          [Sequelize.literal('booking.session_duration'), 'session_duration'],
        ],
        where: {
          session_id: { [Op.is]: null },
          trainer_id: {
            [Op.in]: trainerSchedules.map((ts) => ts.dataValues.trainer_id),
          },
        },
        include: {
          model: Booking,
          as: 'booking',
          attributes: [],
        },
      })
    ));

    const groupedSbq = trainerSBQueue.reduce<{
      [key: number]: ITrainerSbqWithBooking['dataValues'][];
    }>((acc, cur, index, arr) => {
      if (!acc[cur.dataValues.trainer_id]) {
        acc[cur.dataValues.trainer_id] = [cur.dataValues];
      } else {
        if (
          !acc[cur.dataValues.trainer_id].find(
            (objSbq) =>
              objSbq.schedule_date === cur.dataValues.schedule_date &&
              objSbq.schedule_time === cur.dataValues.schedule_time &&
              objSbq.service_id === cur.dataValues.service_id
          )
        ) {
          acc[cur.dataValues.trainer_id].push(cur.dataValues);
        }
      }

      return acc;
    }, {});

    const trainerWiseSbqGroup = [];
    for (const key in groupedSbq) {
      trainerWiseSbqGroup.push({ trainer_id: Number(key), sessions: groupedSbq[key] });
    }

    // Find all the bookings of the tranier so we can check overlapping and remvoe conflicted slot
    // Group all the booking by user id (user id is alternate id of trainer)
    const trainerUserProfile = await (<Promise<ITrainerUserProfile[]>>AppUser.findAll({
      where: { id: { [Op.in]: trainerSchedules.map((ts) => ts.dataValues.trainer_id) } },
      attributes: [
        [Sequelize.literal('"AP"."id"'), 'user_id'],
        [Sequelize.literal('"app_users"."id"'), 'trainer_id'],
      ],
      include: {
        model: AppUser,
        as: 'AP',
        where: { deleted: '0', role_id: STATIC_ROLE.Customer },
        attributes: [],
      },
    }));

    const trainerUserBooking = await Booking.findAll({
      where: [
        {
          user_id: { [Op.in]: trainerUserProfile.map((tup) => tup.dataValues.user_id) },
          booking_status: BOOKING_STATUS.BookingConfirmed,
        },
        Sequelize.literal(
          `NOW() < "bookings"."schedule_date" + ((INTERVAL '1 days') * ("bookings"."service_duration" - 1)) + "bookings"."schedule_time" + ((INTERVAL '1 minutes') * ("bookings"."session_duration"))`
        ),
      ],
    });

    const groupedTrainerBooking = trainerUserBooking.reduce<{
      [key: number]: IBookingInstance['dataValues'][];
    }>((acc, cur, index, arr) => {
      if (!acc[cur.dataValues.user_id]) {
        acc[cur.dataValues.user_id] = [cur.dataValues];
      } else {
        if (
          !acc[cur.dataValues.user_id].find(
            (objSbq) =>
              objSbq.schedule_date === cur.dataValues.schedule_date &&
              objSbq.schedule_time === cur.dataValues.schedule_time &&
              objSbq.service_id === cur.dataValues.service_id
          )
        ) {
          acc[cur.dataValues.user_id].push(cur.dataValues);
        }
      }

      return acc;
    }, {});

    const trainerWiseBookingGroup = [];
    for (const key in groupedTrainerBooking) {
      const trainerId = trainerUserProfile.find((obj) => obj.dataValues.user_id === Number(key))
        ?.dataValues.trainer_id;
      if (trainerId) {
        trainerWiseBookingGroup.push({
          trainer_id: trainerId,
          sessions: groupedTrainerBooking[key],
        });
      }
    }

    return resSuccess({
      data: {
        userTrainerId,
        userForBooking: userForBooking.dataValues,
        serviceForBooking: serviceForBooking.dataValues,
        trainerSchedules: trainerSchedules.map((ts) => ({
          id: ts.dataValues.id,
          trainer_id: ts.dataValues.trainer_id,
          tss: ts.dataValues.TSS.map((objTSS) => ({
            available_day: objTSS.dataValues.available_day,
            available_slot: objTSS.dataValues.available_slot,
          })),
        })),
        availableTrainerSession: trainerWiseSessionGroup,
        trainerSBQueue: trainerWiseSbqGroup,
        trainerBookings: trainerWiseBookingGroup,
      },
    });
  } catch (e) {
    throw e;
  }
};

const generateTrainerScheduleRange = async (
  ts: IBDSTrainerSchedule[],
  serviceDays: number,
  sessionMinutes: number
) => {
  let bookingWindowDays: number | null = null;
  const resConfigBookingWindowDays = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.BookingWindowDays
  );
  if (!(resConfigBookingWindowDays && resConfigBookingWindowDays.dataValues)) {
    return resNotFound({ message: notFoundMessage('Booking window days config') });
  }
  bookingWindowDays = Number(resConfigBookingWindowDays.dataValues.config_value);

  const tsSeries = ts.map((objTs) => ({
    trainer_id: objTs.trainer_id,
    slot: generateSchedule(
      new Date().toISOString().split('T')[0],
      serviceDays,
      sessionMinutes,
      objTs.tss.map((objTss) => ({ day: objTss.available_day, slot: objTss.available_slot })),
      Number(bookingWindowDays)
    ),
  }));

  return resSuccess({ data: tsSeries });
};

const generateSchedule = (
  startDate: string,
  serviceDays: number,
  sessionMinutes: number,
  availableSlotDays: { day: keyof typeof DAY_MAP; slot: string }[],
  bookingWindowDays: number
) => {
  const schedule: {
    start_date: string;
    start_time: string;
    end_time: string;
    session_dates: string[];
  }[] = [];

  let sessionDates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(startDate);
  end.setDate(start.getDate() + bookingWindowDays);

  availableSlotDays.forEach(({ day, slot }) => {
    let current = new Date(startDate);
    current.setDate(current.getDate() + ((DAY_MAP[day] + 7 - current.getDay()) % 7));

    while (current < end) {
      sessionDates = [];
      for (let i = 0; i < serviceDays; i++) {
        let tempDate = new Date(current);
        tempDate.setDate(current.getDate() + i);
        sessionDates.push(tempDate.toISOString().split('T')[0]);
      }
      schedule.push({
        start_date: current.toISOString().split('T')[0],
        start_time: convertTo24HoursFormat(slot),
        end_time: addMinutesTo24HrsStringTime(convertTo24HoursFormat(slot), sessionMinutes),
        session_dates: sessionDates,
      });
      current.setDate(current.getDate() + 7);
    }
  });

  return schedule;
};

const generateDateSeries = (startDate: string, durationDays: number) => {
  const sessionDates: string[] = [];
  let current = new Date(startDate);
  while (sessionDates.length < durationDays) {
    sessionDates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return sessionDates;
};

const removeOverlapping = (
  schedule1: IOvelappingPayload[],
  schedule2: IOvelappingPayload[],
  schedule3: IOvelappingPayload[],
  schedule4: IOvelappingPayload[]
) => {
  let openSlots = [];
  openSlots = scheduleRemoveOverlapping(schedule1, schedule2);
  openSlots = scheduleRemoveOverlapping(openSlots, schedule3);
  openSlots = scheduleRemoveOverlapping(openSlots, schedule4);
  return openSlots;
};

const scheduleRemoveOverlapping = (
  schedule1: IOvelappingPayload[],
  schedule2: IOvelappingPayload[]
) => {
  let scheduleForBooking: { [key: number]: IOvelappingPayload['slot'] } = [];
  let isOverlapped = false;
  for (const st1 of schedule1) {
    const st2WithSameTrainer = schedule2.find((objS2) => objS2.trainer_id === st1.trainer_id);
    if (!st2WithSameTrainer) {
      scheduleForBooking[st1.trainer_id] = st1.slot;
      continue;
    }
    for (const st1Slot of st1.slot) {
      for (const st1SlotDate of st1Slot.session_dates) {
        isOverlapped = false;

        for (const st2Slot of st2WithSameTrainer.slot) {
          for (const st2SlotDate of st2Slot.session_dates) {
            if (
              checIsDateTimeOverlapping(
                {
                  start_time: st1Slot.start_time,
                  end_time: st1Slot.end_time,
                  date: st1SlotDate,
                },
                {
                  start_time: st2Slot.start_time,
                  end_time: st2Slot.end_time,
                  date: st2SlotDate,
                }
              )
            ) {
              isOverlapped = true;
              break;
            }
          }
          if (isOverlapped) {
            break;
          }
        }
        if (isOverlapped) {
          break;
        }
      }
      if (!isOverlapped) {
        if (scheduleForBooking[st1.trainer_id]) {
          scheduleForBooking[st1.trainer_id].push(st1Slot);
        } else {
          scheduleForBooking[st1.trainer_id] = [st1Slot];
        }
      }
    }
  }

  let openShchedule = [];
  for (const key in scheduleForBooking) {
    openShchedule.push({
      trainer_id: Number(key),
      slot: scheduleForBooking[key],
    });
  }

  return openShchedule;
};

const checIsDateTimeOverlapping = (
  source: IDateTimeOvelappingPayload,
  target: IDateTimeOvelappingPayload
) => {
  let start1 = new Date(`${source.date}T${source.start_time}`);
  let end1 = new Date(`${source.date}T${source.end_time}`);
  let start2 = new Date(`${target.date}T${target.start_time}`);
  let end2 = new Date(`${target.date}T${target.end_time}`);

  // Check if the end times are on the next day then move to the next day
  if (end1 < start1) {
    end1.setDate(end1.getDate() + 1);
  }
  if (end2 < start2) {
    end2.setDate(end2.getDate() + 1);
  }

  return start1 < end2 && start2 < end1;
};

const getOpenSlotFromSessionAndSbQueue = async (
  service: IServiceInstance['dataValues'],
  genderId: number,
  userTrainerId: number | null
) => {
  if (service.is_peer_to_peer === '1' || service.is_offline === '1') {
    return resSuccess({ data: [] });
  }

  const resConfigSessionMax = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.SessionMax
  );

  if (!(resConfigSessionMax && resConfigSessionMax.dataValues)) {
    return resNotFound({ message: notFoundMessage('Sesssion max config') });
  }
  const maxSessionMember = Number(resConfigSessionMax.dataValues.config_value);

  // Find available sessions which are not full yet
  const findAvailableSessions = await (<Promise<ISessionsWithCountInstance[]>>Session.findAll({
    attributes: [
      'id',
      'trainer_id',
      'schedule_date',
      'session_start_time',
      [
        Sequelize.cast(Sequelize.fn('count', Sequelize.col('bookings.id')), 'INTEGER'),
        'member_count',
      ],
    ],
    where: [
      { service_id: service.id, deleted: '0' },
      Sequelize.literal(`NOW() < "sessions"."schedule_date"  + "sessions"."session_start_time"`),
      userTrainerId ? { trainer_id: { [Op.ne]: userTrainerId } } : {},
    ],
    include: [
      {
        model: UserInformation,
        as: 'trainer_ui',
        where: [service.is_gender_specific === '1' ? { gender_id: genderId } : {}],
        attributes: [],
      },
      {
        model: Booking,
        as: 'bookings',
        where: { booking_status: BOOKING_STATUS.BookingConfirmed },
        attributes: [],
      },
    ],
    group: ['sessions.id', 'trainer_ui.id'],
    having: [
      Sequelize.where(Sequelize.fn('count', Sequelize.col('bookings.id')), Op.lt, maxSessionMember),
    ],
  }));

  // Find available traine slot booking queue
  const findAvailableSBQueue = await TrainerSlotBookingQueue.findAll({
    attributes: ['trainer_id', 'session_id', 'schedule_date', 'schedule_time'],
    where: [
      { service_id: service.id },
      Sequelize.literal(`NOW() < schedule_date  + schedule_time`),
      userTrainerId ? { trainer_id: { [Op.ne]: userTrainerId } } : {},
    ],
    include: {
      model: UserInformation,
      as: 'trainer_ui',
      where: [service.is_gender_specific === '1' ? { gender_id: genderId } : {}],
      attributes: [],
    },
  });

  const availableSessions = [];
  let availableSBQueue = findAvailableSBQueue.map((obj) => obj.dataValues);
  for (const ses of findAvailableSessions) {
    // find the booking from the slot booking queue which has available session to assign
    const sessionFromSbq = availableSBQueue.filter(
      (objAS) => objAS.session_id === ses.dataValues.id
    );

    // By combining the slot booking queue and session checking like session is full or not
    // If session is going to be full then do not show that session slot
    if (sessionFromSbq.length + ses.dataValues.member_count < maxSessionMember) {
      availableSessions.push({
        ...ses.dataValues,
        member_count: sessionFromSbq.length + ses.dataValues.member_count,
      });
    }
    if (sessionFromSbq.length > 0) {
      availableSBQueue = availableSBQueue.filter((objAS) => objAS.session_id !== ses.dataValues.id);
    }
  }
  availableSBQueue = availableSBQueue.filter((objAS) => !objAS.session_id);

  // Filter out duoplicate session slot of the trainer
  const groupedAvailableSBQueue = availableSBQueue.filter(
    (objSbq, index, arr) =>
      arr.findIndex(
        (objIdx) =>
          objIdx.trainer_id === objSbq.trainer_id &&
          objIdx.service_id === objSbq.service_id &&
          objIdx.schedule_date === objSbq.schedule_date &&
          objIdx.schedule_time === objSbq.schedule_time
      ) === index
  );

  // Combining the slot into one state totalSlots
  const totalSlots: {
    trainer_id: number;
    session_id: number | null;
    schedule_date: string;
    schedule_time: string;
    member_count: number;
  }[] = [];

  for (const itemSession of availableSessions) {
    totalSlots.push({
      trainer_id: itemSession.trainer_id,
      session_id: itemSession.id,
      schedule_date: itemSession.schedule_date,
      schedule_time: itemSession.session_start_time,
      member_count: itemSession.member_count,
    });
  }

  for (const itemSbq of groupedAvailableSBQueue) {
    totalSlots.push({
      trainer_id: itemSbq.trainer_id,
      session_id: null,
      schedule_date: itemSbq.schedule_date,
      schedule_time: itemSbq.schedule_time,
      member_count: availableSBQueue.filter(
        (obj) =>
          itemSbq.trainer_id === obj.trainer_id &&
          itemSbq.service_id === obj.service_id &&
          itemSbq.schedule_date === obj.schedule_date &&
          itemSbq.schedule_time === obj.schedule_time
      ).length,
    });
  }

  return resSuccess({ data: totalSlots.filter((objTS) => objTS.member_count < maxSessionMember) });
};

const removeOverlappingForSelfSession = async (
  openSlots: ITrainerServiceBookingSlot[],
  serviceDuration: number,
  sessionDuration: number,
  userTrainerId: number
) => {
  // Find all the running and upcomning session of the tranier user so we can check overlapping and remvoe conflicted slot
  // Group all the session by trainer id
  const userTrainerSession = await Session.findAll({
    where: [
      {
        trainer_id: userTrainerId,
        deleted: '0',
      },
      Sequelize.literal(
        `NOW() < "sessions"."schedule_date" + ((INTERVAL '1 days') * ("sessions"."service_duration" - 1)) + "sessions"."session_start_time" + ((INTERVAL '1 minutes') * ("sessions"."session_duration"))`
      ),
    ],
  });

  const userTrainerSessionSlot = userTrainerSession.map((objSession) => ({
    start_date: objSession.dataValues.schedule_date,
    start_time: objSession.dataValues.session_start_time,
    end_time: objSession.dataValues.session_end_time,
    session_dates: generateDateSeries(
      objSession.dataValues.schedule_date,
      objSession.dataValues.service_duration
    ),
  }));

  // Find all the slot booking queue of the tranier user so we can check overlapping and remvoe conflicted slot
  // Group all the slot booking queue by trainer id
  const userTrainerSBQueue = await (<Promise<ITrainerSbqWithBooking[]>>(
    TrainerSlotBookingQueue.findAll({
      attributes: [
        'trainer_id',
        'session_id',
        'schedule_date',
        'schedule_time',
        [Sequelize.literal('booking.service_duration'), 'service_duration'],
        [Sequelize.literal('booking.session_duration'), 'session_duration'],
      ],
      where: {
        session_id: { [Op.is]: null },
        trainer_id: userTrainerId,
      },
      include: {
        model: Booking,
        as: 'booking',
        attributes: [],
      },
    })
  ));

  const userTrainerSbqSlot = userTrainerSBQueue.map((objSbq) => ({
    start_date: objSbq.dataValues.schedule_date,
    start_time: objSbq.dataValues.schedule_time,
    end_time: addMinutesTo24HrsStringTime(objSbq.schedule_time, objSbq.dataValues.session_duration),
    session_dates: generateDateSeries(objSbq.schedule_date, objSbq.dataValues.service_duration),
  }));

  const revisedOpenSlot = [];
  let isOverlapped = false;
  for (const st1Slot of openSlots) {
    for (const st1SlotDate of generateDateSeries(st1Slot.schedule_date, serviceDuration)) {
      isOverlapped = false;
      for (const st2Slot of [...userTrainerSessionSlot, ...userTrainerSbqSlot]) {
        for (const st2SlotDate of st2Slot.session_dates) {
          if (
            checIsDateTimeOverlapping(
              {
                start_time: st1Slot.schedule_time,
                end_time: addMinutesTo24HrsStringTime(st1Slot.schedule_time, sessionDuration),
                date: st1SlotDate,
              },
              {
                start_time: st2Slot.start_time,
                end_time: st2Slot.end_time,
                date: st2SlotDate,
              }
            )
          ) {
            isOverlapped = true;
            break;
          }
        }
        if (isOverlapped) {
          break;
        }
      }
      if (isOverlapped) {
        break;
      }
    }
    if (!isOverlapped) {
      revisedOpenSlot.push(st1Slot);
    }
  }

  return revisedOpenSlot;
};
