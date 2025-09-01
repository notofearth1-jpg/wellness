import { Request } from 'express';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  formatReqDateStringToDbDate,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  resUnknownError,
  encryptData,
  getDbFormattedDate,
  clientEncryptData,
  decryptData,
} from '../utils/shared-functions';
import Service, { IServiceInstance } from '../model/service.model';
import {
  ALREADY_GOT_BOOKING,
  DEFAULT_STATUS_CODE_CREATED,
  DEFAULT_STATUS_CODE_SUCCESS,
  FROM_DATE_CAN_NOT_BE_AFTER_TO_DATE,
  REQUIRED_SCHEDULE_MIN_DAYS,
  SCHEDULE_ALREADY_EXIST,
  SCHEDULE_DATE_OVERLAP,
  SCHEDULE_SLOT_CONFLICT,
  SCHEDULE_SLOT_CONFLICT_SUFFIX,
  TIMESLOT_OUT_OF_DURATION_RANGE,
  UNABLE_TO_CREATE_TRAINER_SCHEDULE,
  UNPROCESSABLE_ENTITY_CODE,
  createMessage,
  duplicateMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import { IncludeOptions, Op, Sequelize, WhereOptions } from 'sequelize';
import TimeSlot from '../model/time-slot.model';
import { IAddTraineScheduleBody, ISlotDayConfiguration } from '../data/interfaces/common.interface';
import { INTERVAL_UNIT_CONFIG_VALUE_DAYS, SLOT_DAYS_LIST } from '../utils/app-constants';
import {
  BOOKING_STATUS,
  DATE_DIFFERENCE_IN,
  DAY_MAP,
  GENDER_IDENTITY_ID,
  SERVICE_FOR_GENDER,
  SLOT_DAYS,
  STATIC_ROLE,
} from '../utils/app-enumeration';
import TrainerSchedule, { ITrainerScheduleInstance } from '../model/trainer-schedule.model';
import AppUser, { AppUserInstance } from '../model/app-user.model';
import IntervalUnitTypes, { IntervalUnitTypesInstance } from '../model/interval-unit-types.model';
import dbContext from '../config/dbContext';
import TrainerScheduleSlot, {
  TrainerScheduleSlotInstance,
} from '../model/trainer-schedule-slot.model';
import Session from '../model/session.model';
import Booking from '../model/booking.model';
import UserInformation from '../model/user-information.model';
import TrainerBankInfo from '../model/trainer-bank-info.model';
import TrainerInformation from '../model/trainer-information.model';
import axios, { Method } from 'axios';
import {
  RPX_API_ENDPOINT_CONTACT,
  RPX_API_ENDPOINT_FUND_ACCOUNT,
  RPX_API_HOST_URL,
  RP_KEY_ID,
  RP_KEY_SECRET,
} from '../config/env.var';
import { saveRazorpayXLogs } from '../helpers/log.hepler';
import ServiceCategory from '../model/service-category.model';
import TrainerPreferredServiecType from '../model/trainer-preferred-service-type.model';

interface IAddTrainerScheduleServiceDataValues extends Omit<IServiceInstance, 'dataValues'> {
  slot: string[] | null;
  interval_unit_config_value: keyof typeof INTERVAL_UNIT_CONFIG_VALUE_DAYS;
}

interface IAddTrainerScheduleService extends IServiceInstance {
  dataValues: IAddTrainerScheduleServiceDataValues;
}

interface IValidateTrainerSchedule {
  service_id?: number;
  from_date: string;
  to_date: string;
  day_slot_configuration: ISlotDayConfiguration[];
  trainer_id: number;
  schedule_id?: number;
  authorization?: string;
}

interface IUserTrainerDatavalues extends Omit<AppUserInstance, 'dataValues'> {
  trainer_id: number;
  email: string;
}
interface IUserTrainer extends AppUserInstance {
  dataValues: IUserTrainerDatavalues;
}

interface ITrainerScheduleDatavalues extends Omit<ITrainerScheduleInstance, 'dataValues'> {
  service: {
    dataValues: IServiceInstance['dataValues'] & {
      interval_unit_types: { dataValues: IntervalUnitTypesInstance['dataValues'] };
    };
  };
  TSS: { dataValues: TrainerScheduleSlotInstance['dataValues'] }[];
}
interface ITrainerSchedule extends ITrainerScheduleInstance {
  dataValues: ITrainerScheduleDatavalues;
}

interface IValidaAvailableDates {
  date: Date;
  slot: string;
  day: string;
  session_duration: number;
}

interface ICreateRpxContact {
  name: string;
  email: string;
  contact: string;
}

interface IUpdateRpxContact {
  name: string;
}

interface ICreateRpxFundAccount {
  contact_id: string;
  account_type: string;
  bank_account: {
    name: string;
    ifsc: string;
    account_number: string;
  };
}

interface IRpxAPIServiceMaker {
  url: string;
  method: Method;
  data: any;
}

const getAvailableDates = (
  start: Date,
  end: Date,
  duration: number,
  slotDayConfiguration: ISlotDayConfiguration[],
  sessionDuration: number
) => {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const msInDay = 24 * 60 * 60 * 1000;

  const validDates: IValidaAvailableDates[] = [];

  slotDayConfiguration.forEach(({ day, slot }) => {
    const startDayIndex = DAY_MAP[day as keyof typeof DAY_MAP];
    for (const objSlot of slot) {
      let currentDate = new Date(start);
      while (currentDate <= endDate) {
        const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
        if (dayOfWeek === startDayIndex) {
          const durationDates = [];
          for (let i = 0; i < duration; i++) {
            const currentDurationDate = new Date(currentDate.getTime() + i * msInDay);
            if (currentDurationDate > endDate) {
              break;
            }
            durationDates.push({
              date: currentDurationDate,
              slot: objSlot,
              day,
              session_duration: sessionDuration,
            });
          }
          if (durationDates.length === duration) {
            validDates.push(...durationDates);
          }
          currentDate.setDate(currentDate.getDate() + duration);
        } else {
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }
    }
  });

  return validDates;
};

function parseSlot(date: Date, slot: string, sessionDuration: number) {
  const match = slot.match(/(\d+):(\d+)\s?(AM|PM)/i);
  if (!match) {
    throw new Error('Invalid slot format');
  }
  const [hours, minutes, period] = match.slice(1);
  let hour = parseInt(hours);
  const minute = parseInt(minutes);

  if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
  if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;

  const slotDate = new Date(date);
  slotDate.setHours(hour);
  slotDate.setMinutes(minute);
  slotDate.setSeconds(0);
  slotDate.setMilliseconds(0);

  const endDate = new Date(slotDate.getTime() + sessionDuration * 60000);

  return { start: slotDate, end: endDate };
}

function isSlotOverlap(slotA: IValidaAvailableDates, slotB: IValidaAvailableDates) {
  const { start: startA, end: endA } = parseSlot(slotA.date, slotA.slot, slotA.session_duration);
  const { start: startB, end: endB } = parseSlot(slotB.date, slotB.slot, slotB.session_duration);
  return startA < endB && startB < endA;
}

// VP-301 removing below validation for the set schedule/availability
// const validateTrainerScheduleRequest = async (payload: IValidateTrainerSchedule) => {
//   let { service_id: serviceId } = payload;
//   const {
//     trainer_id: trainerId,
//     schedule_id: scheduleId,
//     authorization,
//     from_date: fromDate,
//     to_date: toDate,
//     day_slot_configuration: daySlotConfigurationList,
//   } = payload;

//   const tokenRes = jwtTokenRes(authorization);

//   const trainerToSetSchedule = await AppUser.findOne({
//     where: { id: trainerId, is_active: '1', deleted: '0' },
//   });

//   if (!(trainerToSetSchedule && trainerToSetSchedule.dataValues)) {
//     return resNotFound({ message: notFoundMessage('Trainer') });
//   }

//   if (tokenRes.id !== trainerToSetSchedule.dataValues.id) {
//     return resUnauthorizedAccess();
//   }

//   let scheduleToBeUpdate;
//   if (scheduleId) {
//     scheduleToBeUpdate = await TrainerSchedule.findOne({
//       where: { id: scheduleId, deleted: '0', trainer_id: trainerToSetSchedule.id },
//     });

//     if (!(scheduleToBeUpdate && scheduleToBeUpdate.dataValues)) {
//       return resNotFound({ message: notFoundMessage('Schedule') });
//     }

//     serviceId = scheduleToBeUpdate.dataValues.service_id;

//     const hasTrainerSession = await Session.findOne({
//       where: {
//         service_id: serviceId,
//         trainer_id: tokenRes.id,
//         schedule_date: {
//           [Op.between]: [
//             scheduleToBeUpdate.dataValues.start_date,
//             scheduleToBeUpdate.dataValues.end_date,
//           ],
//         },
//         deleted: '0',
//       },
//     });

//     if (hasTrainerSession && hasTrainerSession.dataValues) {
//       return resError({
//         code: UNPROCESSABLE_ENTITY_CODE,
//         message: prepareMessageFromParams(ALREADY_GOT_BOOKING, [['action', 'updated']]),
//       });
//     }
//   }

//   const serviceToBeScheduled = await (<Promise<IAddTrainerScheduleService>>Service.findOne({
//     attributes: [
//       'id',
//       'service_title',
//       'service_days',
//       'service_duration',
//       'session_duration',
//       'interval_unit_type_id',
//       [Sequelize.literal('"time_slots"."slot"'), 'slot'],
//       [
//         Sequelize.literal('"interval_unit_types"."unit_config_value"'),
//         'interval_unit_config_value',
//       ],
//     ],
//     where: { id: serviceId, is_active: '1', is_published: '1', deleted: '0' },
//     include: [
//       {
//         required: false,
//         model: TimeSlot,
//         as: 'time_slots',
//         where: { is_active: '1', deleted: '0' },
//         attributes: [],
//       },
//       {
//         model: IntervalUnitTypes,
//         as: 'interval_unit_types',
//         attributes: [],
//       },
//     ],
//   }));

//   if (!(serviceToBeScheduled && serviceToBeScheduled.dataValues)) {
//     return resNotFound({ message: notFoundMessage('Service') });
//   }

//   if (!serviceToBeScheduled.dataValues.service_days) {
//     return resNotFound({ message: notFoundMessage('Service days') });
//   }

//   if (!serviceToBeScheduled.dataValues.slot) {
//     return resNotFound({ message: notFoundMessage('Service slots') });
//   }

//   for (let daySlot of daySlotConfigurationList) {
//     if (!serviceToBeScheduled.dataValues.service_days.includes(daySlot.day)) {
//       return resNotFound({ message: notFoundMessage('Service days') });
//     }
//     for (let slots of daySlot.slot) {
//       if (!serviceToBeScheduled.dataValues.slot.includes(slots)) {
//         return resNotFound({ message: notFoundMessage('Service slots') });
//       }
//     }
//   }

//   const fromDateTime = formatReqDateStringToDateTime(fromDate);
//   const toDateTime = formatReqDateStringToDateTime(toDate);
//   if (fromDateTime > toDateTime) {
//     return resNotFound({ message: FROM_DATE_CAN_NOT_BE_AFTER_TO_DATE });
//   }

//   const serviceDurationDays = Math.ceil(
//     serviceToBeScheduled.dataValues.service_duration *
//       INTERVAL_UNIT_CONFIG_VALUE_DAYS[serviceToBeScheduled.dataValues.interval_unit_config_value]
//   );

//   if (serviceDurationDays > 1) {
//     const scheduleDays = fnDateDifference(fromDateTime, toDateTime, DATE_DIFFERENCE_IN.Days) + 1;

//     if (scheduleDays < serviceDurationDays) {
//       return resBadRequest({ message: REQUIRED_SCHEDULE_MIN_DAYS });
//     }
//   }

//   const availableSchedules = await (<Promise<ITrainerSchedule[]>>TrainerSchedule.findAll({
//     where: {
//       trainer_id: trainerToSetSchedule.dataValues.id,
//       deleted: '0',
//       ...(scheduleToBeUpdate ? { id: { [Op.ne]: scheduleToBeUpdate.dataValues.id } } : {}),
//     },
//     include: [
//       {
//         model: Service,
//         as: 'service',
//         include: [
//           {
//             model: IntervalUnitTypes,
//             as: 'interval_unit_types',
//           },
//         ],
//       },
//       {
//         model: TrainerScheduleSlot,
//         as: 'TSS',
//         where: { deleted: '0' },
//       },
//     ],
//   }));

//   const slotDatesToAdd = getAvailableDates(
//     fromDateTime,
//     toDateTime,
//     calculateServiceDurationDays(
//       serviceToBeScheduled.dataValues.service_duration,
//       serviceToBeScheduled.dataValues.interval_unit_config_value
//     ),
//     daySlotConfigurationList,
//     serviceToBeScheduled.dataValues.session_duration
//   );

//   for (let i = 0; i < slotDatesToAdd.length; i++) {
//     for (let j = i + 1; j < slotDatesToAdd.length; j++) {
//       if (isSlotOverlap(slotDatesToAdd[i], slotDatesToAdd[j])) {
//         return resError({
//           code: UNPROCESSABLE_ENTITY_CODE,
//           message:
//             SCHEDULE_SLOT_CONFLICT +
//             ' ' +
//             prepareMessageFromParams(SCHEDULE_SLOT_CONFLICT_SUFFIX, [
//               ['service', serviceToBeScheduled.dataValues.service_title],
//               ['day', slotDatesToAdd[i].slot],
//               ['slot', slotDatesToAdd[i].day],
//             ]),
//         });
//       }
//     }
//   }

//   let selectedDays = daySlotConfigurationList.map((obj) => obj.day);
//   for (let i = 0; i < slotDatesToAdd.length; i++) {
//     if (selectedDays.includes(slotDatesToAdd[i].day)) {
//       selectedDays = selectedDays.filter((obj) => obj !== slotDatesToAdd[i].day);
//     }
//     if (selectedDays.length === 0) {
//       break;
//     }
//   }

//   if (selectedDays.length > 0) {
//     return resError({
//       code: UNPROCESSABLE_ENTITY_CODE,
//       message: prepareMessageFromParams(TIMESLOT_OUT_OF_DURATION_RANGE, [
//         ['days', serviceDurationDays.toString()],
//       ]),
//     });
//   }

//   let scheduleFromDateTime, scheduleToDateTime;
//   for (let schedule of availableSchedules) {
//     scheduleFromDateTime = formatDbDateStringToDateTime(schedule.dataValues.start_date);
//     scheduleToDateTime = formatDbDateStringToDateTime(schedule.dataValues.end_date);

//     if (fromDateTime <= scheduleToDateTime && toDateTime >= scheduleFromDateTime) {
//       const groupedSlotConfig = schedule.dataValues.TSS.reduce(
//         (acc: ISlotDayConfiguration[], item) => {
//           const existingGroup = acc.find((group) => group.day === item.dataValues.available_day);
//           if (existingGroup) {
//             existingGroup.slot.push(item.dataValues.available_slot);
//           } else {
//             acc.push({
//               day: item.dataValues.available_day,
//               slot: [item.dataValues.available_slot],
//             });
//           }
//           return acc;
//         },
//         []
//       );
//       const alreadyScheduleDates = getAvailableDates(
//         scheduleFromDateTime,
//         scheduleToDateTime,
//         calculateServiceDurationDays(
//           schedule.dataValues.service.dataValues.service_duration,
//           schedule.dataValues.service.dataValues.interval_unit_types.dataValues.unit_config_value
//         ),
//         groupedSlotConfig,
//         schedule.dataValues.service.dataValues.session_duration
//       );
//       for (let i = 0; i < slotDatesToAdd.length; i++) {
//         for (let j = 0; j < alreadyScheduleDates.length; j++) {
//           if (isSlotOverlap(slotDatesToAdd[i], alreadyScheduleDates[j])) {
//             return resError({
//               code: UNPROCESSABLE_ENTITY_CODE,
//               message:
//                 SCHEDULE_SLOT_CONFLICT +
//                 ' ' +
//                 prepareMessageFromParams(SCHEDULE_SLOT_CONFLICT_SUFFIX, [
//                   ['service', schedule.dataValues.service.dataValues.service_title],
//                   ['day', alreadyScheduleDates[j].slot],
//                   ['slot', alreadyScheduleDates[j].day],
//                 ]),
//             });
//           }
//         }
//       }
//     }
//   }

//   // Need below commnted code if need in future to replace current logical code
//   // // The following logic is implemented to check for conflicts between two selected slots by the trainer for availability
//   // // If the service duration is only a few hours or spans only one day, there is no need to check for any conflicting slots between weekdays.
//   // // If the service duration extends beyond a single day, only the conflicting days need to be checked.
//   // if (serviceDurationDays > 1) {
//   //   let conflictedTimes = [];
//   //   let conflictDaysDifference;
//   //   for (let i = 0; i < daySlotConfigurationList.length - 1; i++) {
//   //     conflictedTimes = [];
//   //     for (let j = i + 1; j < daySlotConfigurationList.length; j++) {
//   //       conflictedTimes.push(
//   //         ...daySlotConfigurationList[i].slot.filter((iObjSlot) =>
//   //           daySlotConfigurationList[j].slot.includes(iObjSlot)
//   //         )
//   //       );
//   //       if (conflictedTimes.length > 0) {
//   //         // If the duration of the service exceeds 4 days (equivalent to half of the weekdays, i.e., 7/2 days),
//   //         // and there is a conflict between any two weekdays, then return error
//   //         // We need to account for a gap of 3 days between Monday and Saturday, rather than 6
//   //         // consider the sequence [Saturday - Sunday - Monday], not [Monday - Tuesday - Thursday - Friday - Saturday].
//   //         if (serviceDurationDays >= 4) {
//   //           return resError({ code: UNPROCESSABLE_ENTITY_CODE, message: SCHEDULE_SLOT_CONFLICT });
//   //         }

//   //         conflictDaysDifference = Math.abs(
//   //           SLOT_DAYS_LIST.indexOf(daySlotConfigurationList[i].day as SLOT_DAYS) -
//   //             SLOT_DAYS_LIST.indexOf(daySlotConfigurationList[j].day as SLOT_DAYS)
//   //         );

//   //         // Mon to Sat gap consider the sequence [Saturday - Sunday - Monday], not [Monday - Tuesday - Thursday - Friday - Saturday].
//   //         // So if difference is greate than 4 then need to consider 7 - difference
//   //         if (conflictDaysDifference > 4) {
//   //           conflictDaysDifference = 7 - conflictDaysDifference;
//   //         }
//   //         if (conflictDaysDifference < serviceDurationDays) {
//   //           return resError({ code: UNPROCESSABLE_ENTITY_CODE, message: SCHEDULE_SLOT_CONFLICT });
//   //         }
//   //       }
//   //     }
//   //   }
//   // }

//   // Do not remove below commented code
//   // If the service duration extends beyond a single day, only the conflicting days need to be checked
//   // if (serviceDurationDays > 1) {
//   //   // We require a doubly concatenated list to identify circular sequences of days, such as Saturday followed by Sunday followed by Monday.
//   //   const SHIFTED_SLOT_DAYS = [SLOT_DAYS_LIST[SLOT_DAYS_LIST.length - 1]].concat(
//   //     SLOT_DAYS_LIST.slice(0, SLOT_DAYS_LIST.length - 1)
//   //   );
//   //   const wrappedArray = SHIFTED_SLOT_DAYS.concat(SHIFTED_SLOT_DAYS);

//   //   // For durations exceeding 7 days, the sequence repeats, cycling through the same days.
//   //   // Therefore, for durations equal to or greater than 7 days, we wrap them to 6 days,
//   //   // 6 because as there is no need to compare with the same day.
//   //   const wrappedServiceDuration = serviceDurationDays >= 7 ? 6 : serviceDurationDays;

//   //   //Calculate the difference in total available days compared to the service duration,
//   //   // enabling us to determine which days the trainer can add a schedule.
//   //   const extraDays =
//   //     fnDateDifference(fromDateTime, toDateTime, DATE_DIFFERENCE_IN.Days) + 1 - serviceDurationDays;

//   //   // If the remaining days exceed 6, it indicates that the trainer can select any weekday
//   //   if (extraDays < 6) {
//   //     // Finding acceptable days which can trainer select [from date day + extra days]
//   //     const acceptableDays = wrappedArray.slice(
//   //       fromDateTime.getDay(),
//   //       fromDateTime.getDay() + extraDays + 1
//   //     );

//   //     if (
//   //       daySlotConfigurationList
//   //         .map((objConfiguration) => objConfiguration.day)
//   //         .some((day) => !acceptableDays.includes(day as SLOT_DAYS))
//   //     ) {
//   //       return resError({
//   //         code: UNPROCESSABLE_ENTITY_CODE,
//   //         message: prepareMessageFromParams(TIMESLOT_OUT_OF_DURATION_RANGE, [
//   //           ['days', serviceDurationDays.toString()],
//   //         ]),
//   //       });
//   //     }
//   //   }

//   //   let conflitDaySlots;
//   //   for (let daySlotConfiguration of daySlotConfigurationList) {
//   //     // Determine the days that might conflict based on the duration of the service
//   //     let conflictedDays = wrappedArray.slice(
//   //       SHIFTED_SLOT_DAYS.indexOf(daySlotConfiguration.day as SLOT_DAYS) + 1,
//   //       wrappedServiceDuration + SHIFTED_SLOT_DAYS.indexOf(daySlotConfiguration.day as SLOT_DAYS)
//   //     );

//   //     // Verify whether conflicted days share any overlapping slots with the given day.
//   //     for (let weekday of conflictedDays) {
//   //       conflitDaySlots =
//   //         daySlotConfigurationList.find((objConfiguration) => objConfiguration.day === weekday)
//   //           ?.slot || [];
//   //       if (conflitDaySlots.some((slot) => daySlotConfiguration.slot.includes(slot))) {
//   //         return resError({ code: UNPROCESSABLE_ENTITY_CODE, message: SCHEDULE_SLOT_CONFLICT });
//   //       }
//   //     }
//   //   }
//   // }

//   return resSuccess({
//     data: { trainerToSetSchedule, scheduleToBeUpdate, serviceToBeScheduled, tokenRes },
//   });
// };

const validateTrainerScheduleRequest = async (payload: {
  authorization?: string;
  trainer_id: number;
  schedule_id?: number;
  service_id: number;
  day_slot_configuration: ISlotDayConfiguration[];
}) => {
  try {
    const {
      authorization,
      trainer_id: trainerId,
      schedule_id: scheduleId,
      day_slot_configuration: daySlotConfigurationList,
    } = payload;
    let { service_id: serviceId } = payload;
    const tokenRes = jwtTokenRes(authorization);

    const trainerToSetSchedule = await AppUser.findOne({
      where: { id: trainerId, is_active: '1', deleted: '0' },
    });

    if (!(trainerToSetSchedule && trainerToSetSchedule.dataValues)) {
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    if (tokenRes.id !== trainerToSetSchedule.dataValues.id) {
      return resUnauthorizedAccess();
    }

    let scheduleToBeUpdate;
    if (scheduleId) {
      scheduleToBeUpdate = await TrainerSchedule.findOne({
        where: { id: scheduleId, deleted: '0', trainer_id: trainerToSetSchedule.id },
      });

      if (!(scheduleToBeUpdate && scheduleToBeUpdate.dataValues)) {
        return resNotFound({ message: notFoundMessage('Schedule') });
      }

      serviceId = scheduleToBeUpdate.dataValues.service_id;
    } else {
      const existingSchedule = await TrainerSchedule.findOne({
        where: {
          deleted: '0',
          trainer_id: trainerToSetSchedule.id,
          service_id: serviceId,
        },
      });

      if (existingSchedule && existingSchedule.dataValues) {
        return resError({ message: SCHEDULE_ALREADY_EXIST });
      }
    }

    const serviceToBeScheduled = await (<Promise<IAddTrainerScheduleService>>Service.findOne({
      attributes: [
        'id',
        'service_title',
        'service_days',
        'service_duration',
        'session_duration',
        'interval_unit_type_id',
        [Sequelize.literal('"time_slots"."slot"'), 'slot'],
        [
          Sequelize.literal('"interval_unit_types"."unit_config_value"'),
          'interval_unit_config_value',
        ],
      ],
      where: { id: serviceId, is_active: '1', is_published: '1', deleted: '0' },
      include: [
        {
          required: false,
          model: TimeSlot,
          as: 'time_slots',
          where: { is_active: '1', deleted: '0' },
          attributes: [],
        },
        {
          model: IntervalUnitTypes,
          as: 'interval_unit_types',
          attributes: [],
        },
      ],
    }));

    if (!(serviceToBeScheduled && serviceToBeScheduled.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    if (!serviceToBeScheduled.dataValues.service_days) {
      return resNotFound({ message: notFoundMessage('Service days') });
    }

    if (!serviceToBeScheduled.dataValues.slot) {
      return resNotFound({ message: notFoundMessage('Service slots') });
    }

    for (let daySlot of daySlotConfigurationList) {
      if (!serviceToBeScheduled.dataValues.service_days.includes(daySlot.day)) {
        return resNotFound({ message: notFoundMessage('Service days') });
      }
      for (let slots of daySlot.slot) {
        if (!serviceToBeScheduled.dataValues.slot.includes(slots)) {
          return resNotFound({ message: notFoundMessage('Service slots') });
        }
      }
    }

    return resSuccess({
      data: { trainerToSetSchedule, scheduleToBeUpdate, serviceToBeScheduled, tokenRes },
    });
  } catch (e) {
    throw e;
  }
};

export const addTrainerSchedule = async (req: Request) => {
  try {
    const paylaod: IAddTraineScheduleBody = req.body;
    const { from_date, to_date, day_slot_configuration, is_available } = paylaod;

    const validateAddReq = await validateTrainerScheduleRequest({
      ...paylaod,
      trainer_id: Number(req.params.trainer_id),
      schedule_id: Number(req.params.schedule_id),
      authorization: req.headers.authorization,
    });

    if (validateAddReq.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validateAddReq;
    }
    const { trainerToSetSchedule, serviceToBeScheduled, tokenRes } = validateAddReq.data;

    const trn = await dbContext.transaction();
    try {
      const resCreateTrainerSchedule = await TrainerSchedule.create(
        {
          trainer_id: trainerToSetSchedule.dataValues.id,
          service_id: serviceToBeScheduled.dataValues.id,
          start_date: from_date ? formatReqDateStringToDbDate(from_date) : null,
          end_date: to_date ? formatReqDateStringToDbDate(to_date) : null,
          is_available: is_available,
          created_by: tokenRes.id,
          created_date: getLocalDate(),
          deleted: '0',
        },
        { transaction: trn }
      );

      if (!resCreateTrainerSchedule) {
        return resUnknownError({ message: UNABLE_TO_CREATE_TRAINER_SCHEDULE });
      }

      let bulkSlotPayload = [];
      for (let daySlotConfiguration of day_slot_configuration) {
        for (let slot of daySlotConfiguration.slot) {
          bulkSlotPayload.push({
            trainer_schedule_id: resCreateTrainerSchedule.dataValues.id,
            available_day: daySlotConfiguration.day,
            available_slot: slot,
            deleted: '0',
            created_by: tokenRes.id,
            created_date: getLocalDate(),
          });
        }
      }

      await TrainerScheduleSlot.bulkCreate(bulkSlotPayload, { transaction: trn });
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

export const updateTrainerSchedule = async (req: Request) => {
  try {
    const paylaod: IAddTraineScheduleBody = req.body;
    const { from_date, to_date, day_slot_configuration, is_available } = paylaod;

    const validateAddReq = await validateTrainerScheduleRequest({
      ...paylaod,
      trainer_id: Number(req.params.trainer_id),
      schedule_id: Number(req.params.schedule_id),
      authorization: req.headers.authorization,
    });

    if (validateAddReq.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validateAddReq;
    }
    const { scheduleToBeUpdate, trainerToSetSchedule, serviceToBeScheduled, tokenRes } =
      validateAddReq.data;

    const trn = await dbContext.transaction();
    try {
      const resCreateTrainerSchedule = await TrainerSchedule.update(
        {
          trainer_id: trainerToSetSchedule.dataValues.id,
          service_id: serviceToBeScheduled.dataValues.id,
          start_date: from_date ? formatReqDateStringToDbDate(from_date) : null,
          end_date: to_date ? formatReqDateStringToDbDate(to_date) : null,
          is_available: is_available,
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
          deleted: '0',
        },
        { where: { id: scheduleToBeUpdate.dataValues.id }, transaction: trn }
      );

      if (!resCreateTrainerSchedule) {
        await trn.rollback();
        return resUnknownError({ message: UNABLE_TO_CREATE_TRAINER_SCHEDULE });
      }

      let bulkSlotAddPayload = [];
      let slotIdsToDelete = [];
      let findAvailableSlot: TrainerScheduleSlotInstance | undefined;

      const availableSlots = await TrainerScheduleSlot.findAll({
        where: { trainer_schedule_id: scheduleToBeUpdate.dataValues.id, deleted: '0' },
      });

      slotIdsToDelete = availableSlots.map((objAvailableSlot) => objAvailableSlot.dataValues.id);

      for (let daySlotConfiguration of day_slot_configuration) {
        for (let slot of daySlotConfiguration.slot) {
          findAvailableSlot = availableSlots.find(
            (objAvailableSlot) =>
              objAvailableSlot.available_day === daySlotConfiguration.day &&
              objAvailableSlot.available_slot === slot
          );
          if (findAvailableSlot) {
            slotIdsToDelete = slotIdsToDelete.filter(
              (slotId) => slotId !== findAvailableSlot?.dataValues.id
            );
            await TrainerScheduleSlot.update(
              {
                available_day: daySlotConfiguration.day,
                available_slot: slot,
                modified_by: tokenRes.id,
                modified_date: getLocalDate(),
              },
              {
                where: { id: findAvailableSlot.dataValues.id },
                transaction: trn,
              }
            );
          } else {
            bulkSlotAddPayload.push({
              trainer_schedule_id: scheduleToBeUpdate.dataValues.id,
              available_day: daySlotConfiguration.day,
              available_slot: slot,
              deleted: '0',
              created_by: tokenRes.id,
              created_date: getLocalDate(),
            });
          }
        }
      }

      await TrainerScheduleSlot.bulkCreate(bulkSlotAddPayload, { transaction: trn });
      await TrainerScheduleSlot.update(
        { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
        { where: { id: { [Op.in]: slotIdsToDelete } }, transaction: trn }
      );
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

export const deleteTrainerSchedule = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.id !== Number(req.params.trainer_id)) {
      return resUnauthorizedAccess();
    }

    const scheduleToBeDelete = await TrainerSchedule.findOne({
      where: { id: req.params.schedule_id, deleted: '0', trainer_id: tokenRes.id },
    });

    if (!(scheduleToBeDelete && scheduleToBeDelete.dataValues)) {
      return resNotFound({ message: notFoundMessage('Schedule') });
    }

    // VP-301 Remove validation of session. User can delete the availability regardless its session
    // const hasTrainerSession = await Session.findOne({
    //   where: {
    //     service_id: scheduleToBeDelete.dataValues.service_id,
    //     trainer_id: tokenRes.id,
    //     schedule_date: {
    //       [Op.between]: [
    //         scheduleToBeDelete.dataValues.start_date,
    //         scheduleToBeDelete.dataValues.end_date,
    //       ],
    //     },
    //     deleted: '0',
    //   },
    // });

    // if (hasTrainerSession && hasTrainerSession.dataValues) {
    //   return resError({
    //     code: UNPROCESSABLE_ENTITY_CODE,
    //     message: prepareMessageFromParams(ALREADY_GOT_BOOKING, [['action', 'deleted']]),
    //   });
    // }

    const trn = await dbContext.transaction();
    try {
      await TrainerSchedule.update(
        { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
        { where: { id: scheduleToBeDelete.dataValues.id }, transaction: trn }
      );

      await TrainerScheduleSlot.update(
        { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
        { where: { trainer_schedule_id: scheduleToBeDelete.dataValues.id }, transaction: trn }
      );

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

export const getAllTrainerSchedule = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.id !== Number(req.params.trainer_id)) {
      return resUnauthorizedAccess();
    }
    let {
      perPageRows,
      currentPage,
      orderBy,
      sortBy,
      serviceId,
      scheduleFromDate,
      scheduleToDate,
      showHistoricalData,
    } = req.query;
    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    let data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy.toString() : 'DESC',
      sortBy: sortBy ? sortBy.toString() : 'id',
    };

    const trainerSchedulesWhere: WhereOptions = [
      { deleted: '0', trainer_id: req.params.trainer_id },
      serviceId ? { service_id: serviceId } : {},
      scheduleFromDate
        ? {
            [Op.or]: [
              { start_date: { [Op.gte]: scheduleFromDate } },
              { end_date: { [Op.gte]: scheduleFromDate } },
              {
                [Op.and]: [
                  { start_date: { [Op.gte]: scheduleFromDate } },
                  { end_date: { [Op.is]: null } },
                ],
              },
            ],
          }
        : {},
      scheduleToDate
        ? {
            [Op.or]: [
              { start_date: { [Op.lte]: scheduleToDate } },
              { end_date: { [Op.lte]: scheduleToDate } },
              {
                [Op.and]: [
                  { start_date: { [Op.lte]: scheduleToDate } },
                  { end_date: { [Op.is]: null } },
                ],
              },
            ],
          }
        : {},
      // VP-301 removed start date and end date from availability so no need for historical data
      // showHistoricalData === '1' ? {} : { end_date: { [Op.gte]: getLocalDate() } },
    ];

    const trainerSchedulesInclude = [
      {
        model: Service,
        attributes: [],
        as: 'service',
        include: [
          {
            model: IntervalUnitTypes,
            as: 'interval_unit_types',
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
        ],
      },
      {
        model: AppUser,
        attributes: [],
        as: 'CB',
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
        as: 'MB',
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
        ],
      },
    ];

    const totalItems = await TrainerSchedule.count({
      where: trainerSchedulesWhere,
    });

    data.totalItems = Number(totalItems);

    const schedules = await TrainerSchedule.findAll({
      subQuery: false,
      attributes: [
        'id',
        'trainer_id',
        [Sequelize.literal('"trainer->UI"."full_name"'), 'trainer_name'],
        'service_id',
        [Sequelize.literal('"service"."service_title"'), 'service_title'],
        [Sequelize.literal('"service"."service_duration"'), 'service_duration'],
        [Sequelize.literal('"service->interval_unit_types"."unit_type_text"'), 'unit_type_text'],
        [Sequelize.literal('"service"."is_peer_to_peer"'), 'is_peer_to_peer'],
        [Sequelize.literal('"service"."is_gender_specific"'), 'is_gender_specific'],
        [Sequelize.literal('"service"."session_duration"'), 'session_duration'],
        [Sequelize.literal('"service"."is_offline"'), 'is_offline'],
        'start_date',
        'end_date',
        'is_available',
        'created_date',
        [Sequelize.literal('"CB->UI"."full_name"'), 'created_by'],
        'modified_date',
        [Sequelize.literal('"MB->UI"."full_name"'), 'modified_by'],
        [
          Sequelize.literal(
            `(SELECT COUNT(1) FROM trainer_schedule_slots where trainer_schedule_id="trainer_schedule"."id" AND deleted='0')::INTEGER`
          ),
          'total_selected_slot',
        ],
      ],
      include: trainerSchedulesInclude,
      where: trainerSchedulesWhere,
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: schedules },
    });
  } catch (e) {
    throw e;
  }
};

export const getTrainerSchedule = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.id !== Number(req.params.trainer_id)) {
      return resUnauthorizedAccess();
    }

    const schedule = await TrainerSchedule.findOne({
      attributes: [
        'id',
        'trainer_id',
        [Sequelize.literal('"trainer->UI"."full_name"'), 'trainer_name'],
        'service_id',
        [Sequelize.literal('"service"."service_title"'), 'service_title'],
        'start_date',
        'end_date',
        'is_available',
        'created_date',
        [Sequelize.literal('"CB->UI"."full_name"'), 'created_by'],
        'modified_date',
        [Sequelize.literal('"MB->UI"."full_name"'), 'modified_by'],
      ],
      where: { id: req.params.schedule_id, trainer_id: req.params.trainer_id, deleted: '0' },
      include: [
        {
          model: TrainerScheduleSlot,
          attributes: ['available_day', 'available_slot'],
          as: 'TSS',
          where: { deleted: '0' },
        },
        {
          model: Service,
          attributes: [],
          as: 'service',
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
          ],
        },
        {
          model: AppUser,
          attributes: [],
          as: 'CB',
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
          as: 'MB',
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
      ],
    });

    if (!(schedule && schedule.dataValues)) {
      return resNotFound({ message: notFoundMessage('Schedule') });
    }

    return resSuccess({ data: schedule });
  } catch (e) {
    throw e;
  }
};

export const saveTrainerBankInfo = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { beneficiary_name, beneficiary_account_number, ifsc_code, pan_number } = req.body;

    let trainerId = Number(req.params.id);
    if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) {
      trainerId = tokenRes.id;
    }

    const trainerUser = await (<Promise<IUserTrainer | null>>AppUser.findOne({
      attributes: [
        'id',
        [Sequelize.literal('trainer_information.id'), 'trainer_id'],
        'username',
        [Sequelize.literal('"UI"."email"'), 'email'],
      ],
      where: { id: trainerId, role_id: STATIC_ROLE.Trainer, deleted: '0', is_active: '1' },
      include: [
        {
          model: TrainerInformation,
          as: 'trainer_information',
          where: { deleted: '0', is_active: '1' },
        },
        {
          model: UserInformation,
          as: 'UI',
        },
      ],
    }));

    if (!(trainerUser && trainerUser.dataValues)) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    const availableTrainerBankInfo = await TrainerBankInfo.findOne({
      where: { user_id: trainerUser.dataValues.id, is_active: '1' },
    });
    if (availableTrainerBankInfo && availableTrainerBankInfo.dataValues) {
      return resBadRequest({ message: duplicateMessage('Bank info') });
    }

    const rpxContactPayload = {
      name: beneficiary_name,
      email: trainerUser.dataValues.email,
      contact: trainerUser.dataValues.username,
    };

    const resRpxContact = await createRpxContact(rpxContactPayload);

    if (resRpxContact.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resRpxContact;
    }

    const rpxFundAccountPayload = {
      contact_id: resRpxContact.data.id,
      account_type: 'bank_account',
      bank_account: {
        name: beneficiary_name,
        ifsc: ifsc_code,
        account_number: beneficiary_account_number,
      },
    };

    const resRpxFundAccount = await createRpxFundAccount(rpxFundAccountPayload);
    if (resRpxFundAccount.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resRpxFundAccount;
    }

    const resTrainerBankInfo = await TrainerBankInfo.create({
      user_id: trainerUser.dataValues.id,
      trainer_id: trainerUser.dataValues.trainer_id,
      beneficiary_name,
      beneficiary_account_number,
      ifsc_code,
      pan_number: encryptData(pan_number),
      rpx_contact_id: resRpxContact.data.id,
      rpx_fund_account_id: resRpxFundAccount.data.id,
      is_active: '1',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    });

    if (!(resTrainerBankInfo && resTrainerBankInfo.dataValues)) {
      return resUnknownError({ data: resTrainerBankInfo });
    }

    return resSuccess({ message: createMessage('Bank info') });
  } catch (e: any) {
    throw e;
  }
};

export const updateTrainerBankInfo = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { beneficiary_name, beneficiary_account_number, ifsc_code, pan_number } = req.body;

    const trainerBankInfoToUpdate = await TrainerBankInfo.findOne({
      where: {
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { user_id: tokenRes.id } : {}),
        id: req.params.trainer_bank_info_id,
        is_active: '1',
      },
    });
    if (!(trainerBankInfoToUpdate && trainerBankInfoToUpdate.dataValues)) {
      return resNotFound({ message: notFoundMessage('Bank info') });
    }

    if (trainerBankInfoToUpdate.dataValues.beneficiary_name !== beneficiary_name) {
      const rpxContactPayload = {
        name: beneficiary_name,
      };

      const resRpxContact = await updateRpxContact(
        trainerBankInfoToUpdate.dataValues.rpx_contact_id,
        rpxContactPayload
      );

      if (resRpxContact.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resRpxContact;
      }
    }

    if (
      trainerBankInfoToUpdate.dataValues.beneficiary_account_number !==
        beneficiary_account_number ||
      trainerBankInfoToUpdate.dataValues.ifsc_code !== ifsc_code
    ) {
      const bankInfoToActivate = await TrainerBankInfo.findOne({
        where: {
          user_id: trainerBankInfoToUpdate.dataValues.user_id,
          beneficiary_account_number,
          ifsc_code,
          is_active: '0',
        },
      });

      const resDeactivateFundAccount = await activateOrDeactivateRpxFundAccount(
        trainerBankInfoToUpdate.rpx_fund_account_id,
        false
      );
      if (resDeactivateFundAccount.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resDeactivateFundAccount;
      }

      const trn = await dbContext.transaction();
      try {
        await TrainerBankInfo.update(
          {
            is_active: '0',
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
          },
          {
            where: { id: trainerBankInfoToUpdate.dataValues.id },
            transaction: trn,
          }
        );

        if (bankInfoToActivate && bankInfoToActivate.dataValues) {
          const resActivateFundAccount = await activateOrDeactivateRpxFundAccount(
            bankInfoToActivate.rpx_fund_account_id,
            true
          );
          if (resActivateFundAccount.code !== DEFAULT_STATUS_CODE_SUCCESS) {
            await trn.rollback();
            return resActivateFundAccount;
          }

          await TrainerBankInfo.update(
            {
              beneficiary_name,
              beneficiary_account_number,
              ifsc_code,
              pan_number: encryptData(pan_number),
              is_active: '1',
              modified_by: tokenRes.id,
              modified_date: getLocalDate(),
            },
            {
              where: { id: bankInfoToActivate.dataValues.id },
              transaction: trn,
            }
          );
        } else {
          const rpxFundAccountPayload = {
            contact_id: trainerBankInfoToUpdate.dataValues.rpx_contact_id,
            account_type: 'bank_account',
            bank_account: {
              name: beneficiary_name,
              ifsc: ifsc_code,
              account_number: beneficiary_account_number,
            },
          };
          const resCeateFundAccount = await createRpxFundAccount(rpxFundAccountPayload);
          if (resCeateFundAccount.code !== DEFAULT_STATUS_CODE_SUCCESS) {
            await trn.rollback();
            return resCeateFundAccount;
          }

          await TrainerBankInfo.create(
            {
              user_id: trainerBankInfoToUpdate.user_id,
              trainer_id: trainerBankInfoToUpdate.trainer_id,
              beneficiary_name,
              beneficiary_account_number,
              ifsc_code,
              pan_number: encryptData(pan_number),
              rpx_contact_id: trainerBankInfoToUpdate.dataValues.rpx_contact_id,
              rpx_fund_account_id: resCeateFundAccount.data.id,
              is_active: '1',
              created_by: tokenRes.id,
              created_date: getLocalDate(),
            },
            { transaction: trn }
          );
        }
        await trn.commit();
      } catch (e) {
        await trn.rollback();
        throw e;
      }
    } else {
      const resTrainerBankInfo = await TrainerBankInfo.update(
        {
          beneficiary_name,
          beneficiary_account_number,
          ifsc_code,
          pan_number: encryptData(pan_number),
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        {
          where: { id: trainerBankInfoToUpdate.dataValues.id },
        }
      );

      if (!resTrainerBankInfo[0]) {
        return resUnknownError({ data: resTrainerBankInfo });
      }
    }

    return resSuccess({ message: updateMessage('Bank info') });
  } catch (e) {
    throw e;
  }
};

export const getTrainerBankInfoByTrainerId = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let trainerId = Number(req.params.id);
    if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) {
      trainerId = tokenRes.id;
    }

    const trainerBankInfoToFetch = await TrainerBankInfo.findOne({
      where: { user_id: trainerId, is_active: '1' },
      attributes: [
        'id',
        'beneficiary_name',
        'beneficiary_account_number',
        'ifsc_code',
        'pan_number',
        'is_active',
      ],
    });

    if (!(trainerBankInfoToFetch && trainerBankInfoToFetch.dataValues)) {
      return resNotFound({ message: notFoundMessage('Bank info') });
    }

    const decryptedPanNumber = decryptData(trainerBankInfoToFetch.dataValues.pan_number);

    const decryptedTrainerBankInfo = {
      ...trainerBankInfoToFetch.dataValues,
      pan_number: decryptedPanNumber,
    };

    const encryptRes = await clientEncryptData(
      JSON.stringify(decryptedTrainerBankInfo),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({ data: encryptRes.data });
  } catch (e) {
    throw e;
  }
};

export const getAllTrainerBankInfo = async (req: Request) => {
  try {
    var { perPageRows, currentPage, orderBy, sortBy, search } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'id',
    };

    const trainerBankInfoInclude: IncludeOptions = {
      model: AppUser,
      as: 'app_users',
      attributes: [],
      include: [{ model: UserInformation, as: 'UI', attributes: [] }],
    };

    const trainerBankInfoWhere: WhereOptions = [
      search
        ? Sequelize.where(Sequelize.col('"app_users->UI"."full_name"'), {
            [Op.iLike]: `%${search}%`,
          })
        : {},
    ];

    const totalItems = await TrainerBankInfo.count({
      where: trainerBankInfoWhere,
      include: trainerBankInfoInclude,
    });

    data.totalItems = Number(totalItems);
    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    const trainerBankInfoList = await TrainerBankInfo.findAll({
      include: trainerBankInfoInclude,
      attributes: [
        'id',
        'beneficiary_name',
        'beneficiary_account_number',
        'ifsc_code',
        'pan_number',
        [Sequelize.literal('"app_users->UI"."full_name"'), 'trainer_name'],
        'is_active',
        'created_date',
        'modified_date',
      ],
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: trainerBankInfoWhere,
    });

    const decryptedTrainerBankInfoList = trainerBankInfoList.map((record) => {
      const decryptedPanNumber = decryptData(record.dataValues.pan_number);
      return {
        ...record.dataValues,
        pan_number: decryptedPanNumber,
      };
    });

    const encryptRes = await clientEncryptData(
      JSON.stringify({ pagination: data, item: decryptedTrainerBankInfoList }),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({
      data: encryptRes.data,
    });
  } catch (e) {
    throw e;
  }
};

const createRpxContact = async (payload: ICreateRpxContact) => {
  try {
    const resContact = await rpxAPIServiceMaker({
      url: RPX_API_ENDPOINT_CONTACT,
      method: 'post',
      data: payload,
    });

    if (
      resContact.status === DEFAULT_STATUS_CODE_SUCCESS ||
      resContact.status === DEFAULT_STATUS_CODE_CREATED
    ) {
      return resSuccess({ data: resContact.data });
    } else {
      return resError({ data: resContact.data });
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      return resError({ data: e?.response?.data, message: e?.response?.data?.error?.description });
    }
    throw e;
  }
};

const updateRpxContact = async (contact_id: string, payload: IUpdateRpxContact) => {
  try {
    const resContact = await rpxAPIServiceMaker({
      url: RPX_API_ENDPOINT_CONTACT + '/' + contact_id,
      method: 'patch',
      data: payload,
    });

    if (resContact.status === DEFAULT_STATUS_CODE_SUCCESS) {
      return resSuccess({ data: resContact.data });
    } else {
      return resError({ data: resContact.data });
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      return resError({ data: e?.response?.data, message: e?.response?.data?.error?.description });
    }
    throw e;
  }
};

const createRpxFundAccount = async (payload: ICreateRpxFundAccount) => {
  try {
    const resFundAccount = await rpxAPIServiceMaker({
      url: RPX_API_ENDPOINT_FUND_ACCOUNT,
      method: 'post',
      data: payload,
    });

    if (
      resFundAccount.status === DEFAULT_STATUS_CODE_CREATED ||
      resFundAccount.status === DEFAULT_STATUS_CODE_SUCCESS
    ) {
      return resSuccess({ data: resFundAccount.data });
    } else {
      return resError({ data: resFundAccount.data });
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      return resError({ data: e?.response?.data, message: e?.response?.data?.error?.description });
    }
    throw e;
  }
};

const activateOrDeactivateRpxFundAccount = async (fundAccountId: string, active: boolean) => {
  try {
    const resFundAccount = await rpxAPIServiceMaker({
      url: RPX_API_ENDPOINT_FUND_ACCOUNT + '/' + fundAccountId,
      method: 'patch',
      data: { active },
    });

    if (resFundAccount.status === DEFAULT_STATUS_CODE_SUCCESS) {
      return resSuccess({ data: resFundAccount.data });
    } else {
      return resError({ data: resFundAccount.data });
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      return resError({ data: e?.response?.data, message: e?.response?.data?.error?.description });
    }
    throw e;
  }
};

export const rpxAPIServiceMaker = async (payload: IRpxAPIServiceMaker) => {
  const rpxLogPayload = {
    start_time: getLocalDate(),
    end_time: getLocalDate(),
    url: payload.url,
    payload: payload.data,
    response: null,
  };

  try {
    const rpxRes = await axios.request({
      url: payload.url,
      method: payload.method,
      baseURL: RPX_API_HOST_URL,
      data: payload.data,
      auth: {
        username: RP_KEY_ID,
        password: RP_KEY_SECRET,
      },
    });

    rpxLogPayload.response = rpxRes.data;
    return rpxRes;
  } catch (e: any) {
    if (e?.response?.data?.error) {
      rpxLogPayload.response = e?.response?.data;
    } else {
      rpxLogPayload.response = e;
    }

    throw e;
  } finally {
    rpxLogPayload.end_time = getLocalDate();
    saveRazorpayXLogs(rpxLogPayload);
  }
};

export const getAvailableServiceForTrainer = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findTrainerGender = await UserInformation.findOne({
      where: {
        app_user_id: tokenRes.id,
        deleted: '0',
      },
      attributes: ['gender_id'],
    });

    if (!findTrainerGender) {
      return resError({ message: notFoundMessage('User Information') });
    }

    const findService = await Service.findAll({
      attributes: [
        [Sequelize.literal('services.id'), 'data_value'],
        [Sequelize.literal('services.service_title'), 'display_value'],
      ],
      where: {
        deleted: '0',
        is_active: '1',
        is_published: '1',
        publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
        service_for_gender: {
          [Op.in]:
            findTrainerGender.dataValues.gender_id === GENDER_IDENTITY_ID.Male
              ? [SERVICE_FOR_GENDER.Both, SERVICE_FOR_GENDER.Male]
              : [SERVICE_FOR_GENDER.Both, SERVICE_FOR_GENDER.Female],
        },
      },
      include: [
        {
          model: ServiceCategory,
          as: 'service_category',
          attributes: [],
          include: [
            {
              model: TrainerPreferredServiecType,
              as: 'TPST',
              attributes: [],
              where: {
                user_id: tokenRes.id,
                is_approved: '1',
              },
            },
          ],
          required: true,
        },
      ],
    });

    return resSuccess({
      data: findService,
    });
  } catch (e) {
    throw e;
  }
};
