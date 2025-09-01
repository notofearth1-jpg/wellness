import * as admin from 'firebase-admin';
// Added to config file so no need to import here
// Remove if everyting go smooth with staging environment
// import * as serviceAccount from '../../private/vp-dev-7a1f2-firebase-adminsdk-3dfjx-d68a332ce6.json';
import {
  calculateTimeDifference,
  formatTimeWithOffset,
  getDaysDifferenceFromToday,
  getLocalDate,
  prepareMessageFromParams,
  resError,
  resNotFound,
  resSuccess,
} from '../utils/shared-functions';
import { jwtTokenRes } from '../helpers/jwt.helper';
import NotificationTokens from '../model/notification-token.model';
import { Request } from 'express';
import AppUser from '../model/app-user.model';
import {
  BOOKING_STATUS,
  ENTITY_TYPE,
  NOTIFICATION_FOR,
  SUBSCRIPTION_STATUS,
  SYSTEM_CONFIGURATION_KEYS,
} from '../utils/app-enumeration';
import { Op, Sequelize } from 'sequelize';
import {
  DEBUG_MODE,
  DEBUG_MODE_RECIPIENT,
  DIGITAL_OCEAN_BUCKET_NAME,
  DIGITAL_OCEAN_CDN_SPACES,
  MEETING_EXPIRY_NOTIFICATION_SEND_DAYS,
} from '../config/env.var';
import { GET_ROLE_BY_NOTIFICATION_FOR } from '../utils/app-constants';
import {
  DEFAULT_STATUS_CODE_ERROR,
  EVENT_ABOUT_TO_START,
  EVENT_REMINDER,
  EVENT_REMINDER_MESSAGE,
  EVENT_REMINDER_MINUTES,
  EXPIRED,
  EXPIRING,
  MEETING_LINK_EXPIRY_DATE,
  MEETING_LINK_EXPIRY_REMINDER,
  NO_DEVICE_TOKEN,
  SESSION_ABOUT_TO_START,
  SESSION_REMINDER,
  SESSION_REMINDER_MESSAGE,
  SESSION_REMINDER_MINUTES,
  SUBSCRIPTION_PACKAGE_EXPRIRATION,
  notFoundMessage,
} from '../utils/app-messages';
import Subscription, { ISubscriptionInstance } from '../model/subscription.model';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import SubscriptionPackages from '../model/subscription-packages.model';
import Events from '../model/events.model';
import Booking, { IBooking, IBookingInstance } from '../model/booking.model';
import Service from '../model/service.model';
import Session, { ISessionInstance } from '../model/session.model';
import { saveInternalErrorLogs } from '../helpers/log.hepler';
import UserInformation from '../model/user-information.model';
import {
  bookingReminderEmail,
  trainerSessionReminderEmail,
  trainerMeetingLinkExpiryReminderEmail,
} from './email-notification.service';

import MeetingDetails, { IMeetingDetailsInstance } from '../model/meeting-details.model';

// Added to config file so no need to import here
// Remove if everyting go smooth with staging environment
// Initialize Firebase Admin SDK
// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
//   databaseURL: 'https://vp-dev-7a1f2.firebaseio.com', // Replace with your Firebase project URL
// });

export const sendPushNotificationToTokens = async (
  deviceTokens: string[],
  title: string,
  body: string,
  imageUrl?: string
) => {
  try {
    if (deviceTokens.length === 0) {
      resError({ message: NO_DEVICE_TOKEN, code: DEFAULT_STATUS_CODE_ERROR });
      return;
    }

    const payload = {
      notification: {
        title,
        body,
        icon: imageUrl,
      },
    };

    const sendNotifications = [
      // this may be needed in to send general notification
      // admin.messaging().sendMulticast({ tokens: deviceTokens, ...payload }) ,
      admin.messaging().sendEachForMulticast({
        tokens: deviceTokens,
        webpush: { notification: payload.notification },
      }),
    ];

    const responses = await Promise.all(sendNotifications);

    responses.forEach((response, idx) => {
      if (response.failureCount > 0) {
        const failedTokens: string[] = [];
        response.responses.forEach((resp, subIdx) => {
          if (!resp.success) {
            failedTokens.push(deviceTokens[idx * response.responses.length + subIdx]);
          }
        });
      } else {
        return resSuccess();
      }
    });
  } catch (error) {
    throw error;
  }
};

export const createNotificationToken = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { fcm_token } = req.body;

    // Try to find or create the notification token
    const [notificationToken, created] = await NotificationTokens.findOrCreate({
      where: { user_id: tokenRes.id },
      defaults: {
        user_id: tokenRes.id,
        fcm_token: fcm_token,
        token_capture_date: getLocalDate(),
      },
    });

    if (!created) {
      await NotificationTokens.update(
        { fcm_token: fcm_token },
        { where: { user_id: tokenRes.id } }
      );
    }

    return resSuccess({});
  } catch (error) {
    throw error;
  }
};

interface ISubscriptionDatavalues extends Omit<ISubscriptionInstance, 'dataValues'> {
  fcm_token: string;
  package_title: string;
  event_start_time: string;
  event_title: string;
}

interface ISubscriptionValue extends ISubscriptionInstance {
  dataValues: ISubscriptionDatavalues;
}

interface IOverAllBookingSpentDatavalues extends Omit<IOverAllBookingSpent, 'dataValues'> {
  fcm_token: string;
  service_title: string;
}

interface IOverAllBookingSpent extends IBookingInstance {
  dataValues: IOverAllBookingSpentDatavalues;
}

interface ISessionsDatavalues extends Omit<ISession, 'dataValues'> {
  fcm_token: string;
  service_title: string;
}

interface ISession extends ISessionInstance {
  dataValues: ISessionsDatavalues;
}

interface IMeetingDEtailsDatavalues extends Omit<IMeetingDetails, 'dataValues'> {
  fcm_token: string;
  trainer_name: string;
  trainer_email: string;
}

interface IMeetingDetails extends IMeetingDetailsInstance {
  dataValues: IMeetingDEtailsDatavalues;
}

interface ISessionsEmailDatavalues extends Omit<ISession, 'dataValues'> {
  trainer_email: string;
  service_title: string;
  trainer_name: string;
}

interface ISessionEmail extends ISessionInstance {
  dataValues: ISessionsEmailDatavalues;
}

interface IBookingsEmailDatavalues extends Omit<IBooking, 'dataValues'> {
  service_title: string;
  user_name: string;
  user_email: string;
}

interface IBookingEmail extends IBookingInstance {
  dataValues: IBookingsEmailDatavalues;
}

export const sendNotificationsTo = async (req: Request) => {
  try {
    const { notfication_for, notification_title, notification_body, image_url } = req.body;

    const notificationTokens = await NotificationTokens.findAll({
      attributes: ['user_id', 'fcm_token'],
      include: {
        model: AppUser,
        attributes: [],
        as: 'app_users',
        where: {
          role_id: { [Op.in]: GET_ROLE_BY_NOTIFICATION_FOR[notfication_for as NOTIFICATION_FOR] },
        },
      },
    });

    let fcmTokens;

    if (notificationTokens && notificationTokens.length > 0) {
      fcmTokens = notificationTokens.map((token) => token.fcm_token);
      await sendPushNotificationToTokens(
        fcmTokens,
        notification_title,
        notification_body,
        DIGITAL_OCEAN_CDN_SPACES + '/' + DIGITAL_OCEAN_BUCKET_NAME + '/' + image_url
      );
    }

    return resSuccess();
  } catch (error) {
    throw error;
  }
};

export const packageExpriryReminderNotification = async () => {
  try {
    const reminderSubscriptionPackageExpiryConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.ReminderSubscriptionPackageExpiry
    );
    if (
      !(
        reminderSubscriptionPackageExpiryConfig &&
        reminderSubscriptionPackageExpiryConfig.dataValues
      )
    ) {
      return resNotFound({
        message: notFoundMessage('Reminder Subscription Package Expiry Config'),
      });
    }

    // Calculate the date 4 days from today
    const today = getLocalDate();
    const startOfToday = new Date(today.setHours(0, 0, 0, 0)).toISOString();

    // Calculate the end of the day 4 days from today (T23:59:59)
    const fourDaysFromNow = new Date(today);
    fourDaysFromNow.setDate(
      today.getDate() + Number(reminderSubscriptionPackageExpiryConfig.dataValues.config_value)
    );

    const endOfFourDaysFromNow = new Date(fourDaysFromNow.setHours(23, 59, 59, 999)).toISOString();

    const whereClause = [
      {
        subscription_status: SUBSCRIPTION_STATUS.SubscriptionConfirmed,
        '$subscriber.deleted$': '0',
        '$subscriber.is_active$': '1',
        entity_type: ENTITY_TYPE.SubscriptionPackages,
        expiry_date: {
          [Op.between]: [startOfToday, endOfFourDaysFromNow],
        },
      },
    ];

    const findPaymentTransactions = await (<Promise<ISubscriptionValue[]>>Subscription.findAll({
      where: whereClause,
      attributes: [
        [Sequelize.literal(`"subscriber->token"."fcm_token"`), 'fcm_token'],
        'expiry_date',
        [Sequelize.literal(`"package"."package_title"`), 'package_title'],
      ],
      include: [
        {
          model: AppUser,
          as: 'subscriber',
          attributes: [],
          include: [
            {
              model: NotificationTokens,
              as: 'token',
              attributes: [],
            },
          ],
        },
        {
          model: SubscriptionPackages,
          as: 'package',
          attributes: [],
        },
      ],
    }));

    if (findPaymentTransactions && findPaymentTransactions.length > 0) {
      findPaymentTransactions.forEach((item) => {
        const daysDifference = getDaysDifferenceFromToday(item.expiry_date);

        let message: string;

        if (daysDifference === 0) {
          message = `Your package (${item.dataValues.package_title}) will expire today!`;
        } else {
          message = `Your package (${item.dataValues.package_title}) will expire in ${
            daysDifference === 1 ? '1 day!' : `${daysDifference} days!`
          }`;
        }

        if (item.dataValues.fcm_token) {
          sendPushNotificationToTokens(
            [item.dataValues.fcm_token],
            SUBSCRIPTION_PACKAGE_EXPRIRATION,
            message
          );
        }
      });
    }

    return resSuccess({ data: findPaymentTransactions });
  } catch (e) {
    saveInternalErrorLogs({ error: e, fn: 'packageExpriryReminderNotification' });
  }
};

export const eventReminderNotification = async () => {
  try {
    const reminderEventStartTimeConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.ReminderEventAndSession
    );

    if (!(reminderEventStartTimeConfig && reminderEventStartTimeConfig.dataValues)) {
      return resNotFound({
        message: notFoundMessage('Reminder event and session Config'),
      });
    }

    const currentTime = getLocalDate();
    const startTimeFormatted = formatTimeWithOffset(currentTime);

    const whereClause = [
      {
        subscription_status: SUBSCRIPTION_STATUS.SubscriptionConfirmed,
        entity_type: ENTITY_TYPE.Event,
      },
      { '$subscriber.deleted$': '0', '$subscriber.is_active$': '1' },

      Sequelize.where(
        Sequelize.literal(`event.event_start_date + (event.event_start_time::time)::interval`),
        {
          [Op.gte]: Sequelize.literal(`NOW() + INTERVAL '5 hour 30 minute'`),
        }
      ),
      Sequelize.where(
        Sequelize.literal(`event.event_start_date + (event.event_start_time::time)::interval`),
        {
          [Op.lte]: Sequelize.literal(
            `NOW() + INTERVAL '5 hour 30 minute' + INTERVAL '${Number(
              reminderEventStartTimeConfig.dataValues.config_value
            )} hour'`
          ),
        }
      ),
    ];

    const findSubscribedEvents = await (<Promise<ISubscriptionValue[]>>Subscription.findAll({
      where: whereClause,
      attributes: [
        [Sequelize.literal(`"subscriber->token"."fcm_token"`), 'fcm_token'],
        [Sequelize.literal(`"event"."title"`), 'event_title'],
        [Sequelize.literal(`"event"."event_start_date"`), 'event_start_date'],
        [Sequelize.literal(`"event"."event_start_time"`), 'event_start_time'],
      ],
      include: [
        {
          model: AppUser,
          as: 'subscriber',
          attributes: [],
          include: [
            {
              model: NotificationTokens,
              as: 'token',
              attributes: [],
            },
          ],
        },
        {
          model: Events,
          as: 'event',
          attributes: [],
        },
      ],
    }));

    let message: string;

    if (findSubscribedEvents && findSubscribedEvents.length > 0) {
      findSubscribedEvents.forEach((item) => {
        const hoursDifference = calculateTimeDifference(
          startTimeFormatted,
          item.dataValues.event_start_time
        );

        if (hoursDifference.hours > 0) {
          // message = `Get ready for an unforgettable experience. Your event will start in ${hoursDifference.hours} hour`;
          message = prepareMessageFromParams(EVENT_REMINDER_MESSAGE, [
            ['hours', hoursDifference.hours.toString()],
          ]);

          if (hoursDifference.hours > 1) {
            message += 's'; // Pluralize "hour" if more than 1 hour
          }
          if (hoursDifference.minutes > 0) {
            message += ` and ${hoursDifference.minutes} minute`;
            if (hoursDifference.minutes > 1) {
              message += 's'; // Pluralize "minute" if more than 1 minute
            }
          }
        } else if (hoursDifference.minutes > 0) {
          message = prepareMessageFromParams(EVENT_REMINDER_MINUTES, [
            ['minutes', hoursDifference.minutes.toString()],
          ]);

          if (hoursDifference.minutes > 1) {
            message += 's'; // Pluralize "minute" if more than 1 minute
          }
        } else {
          message = EVENT_ABOUT_TO_START;
        }

        if (item.dataValues.fcm_token) {
          sendPushNotificationToTokens(
            [item.dataValues.fcm_token],
            EVENT_REMINDER + item.dataValues.event_title,
            message
          );
        }
      });
    }

    return resSuccess({ data: findSubscribedEvents });
  } catch (e) {
    saveInternalErrorLogs({ error: e, fn: 'eventReminderNotification' });
  }
};

export const sessionReminderNotification = async () => {
  try {
    const reminderEventStartTimeConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.ReminderEventAndSession
    );

    if (!(reminderEventStartTimeConfig && reminderEventStartTimeConfig.dataValues)) {
      return resNotFound({
        message: notFoundMessage('Reminder event and session Config'),
      });
    }

    const currentTime = getLocalDate();
    const startTimeFormatted = formatTimeWithOffset(currentTime);

    const whereClause = [
      {
        booking_status: BOOKING_STATUS.BookingConfirmed,
        '$user.deleted$': '0',
        '$user.is_active$': '1',
      },

      Sequelize.where(
        Sequelize.literal(`bookings.schedule_date + (bookings.schedule_time::time)::interval`),
        {
          [Op.gte]: Sequelize.literal(`NOW()`),
        }
      ),
      Sequelize.where(
        Sequelize.literal(`bookings.schedule_date + (bookings.schedule_time::time)::interval`),
        {
          [Op.lte]: Sequelize.literal(
            `NOW() + INTERVAL '${Number(
              reminderEventStartTimeConfig.dataValues.config_value
            )} hour'`
          ),
        }
      ),
    ];

    const findSubscribedEvents = await (<Promise<IOverAllBookingSpent[]>>Booking.findAll({
      where: whereClause,
      attributes: [
        [Sequelize.literal(`"user->token"."fcm_token"`), 'fcm_token'],
        [Sequelize.literal(`"service"."service_title"`), 'service_title'],
        'schedule_time',
        'id',
      ],

      include: [
        {
          model: AppUser,
          as: 'user',
          attributes: [],
          include: [
            {
              model: NotificationTokens,
              as: 'token',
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
    }));

    let message: string;

    if (findSubscribedEvents && findSubscribedEvents.length > 0) {
      findSubscribedEvents.forEach(async (item) => {
        const hoursDifference = calculateTimeDifference(
          startTimeFormatted,
          item.dataValues.schedule_time
        );
        if (hoursDifference.hours > 0) {
          message = prepareMessageFromParams(SESSION_REMINDER_MESSAGE, [
            ['hours', hoursDifference.hours.toString()],
          ]);

          if (hoursDifference.hours > 1) {
            message += 's';
          }
          if (hoursDifference.minutes > 0) {
            message += ` and ${hoursDifference.minutes} minute`;
            if (hoursDifference.minutes > 1) {
              message += 's';
            }
          }
        } else if (hoursDifference.minutes > 0) {
          message = prepareMessageFromParams(SESSION_REMINDER_MINUTES, [
            ['minutes', hoursDifference.minutes.toString()],
          ]);

          if (hoursDifference.minutes > 1) {
            message += 's';
          }
        } else {
          message = SESSION_ABOUT_TO_START;
        }

        if (item.dataValues.fcm_token) {
          sendPushNotificationToTokens(
            [item.dataValues.fcm_token],
            SESSION_REMINDER + item.dataValues.service_title,
            message
          );
        }
        await sendUserBookingsEmail(item.id);
      });
    }

    return resSuccess({ data: findSubscribedEvents });
  } catch (e) {
    saveInternalErrorLogs({ error: e, fn: 'sessionReminderNotification' });
  }
};

export const sendUserBookingsEmail = async (booking_id: number) => {
  const findData = await (<Promise<IBookingEmail>>Booking.findOne({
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
      'schedule_date',
      'schedule_time',
      'booking_number',
      [Sequelize.literal(`"service"."service_title"`), 'service_title'],
      [Sequelize.literal(`"user->user_information"."full_name"`), 'user_name'],
      [Sequelize.literal(`"user->user_information"."email"`), 'user_email'],
    ],
    where: { id: booking_id },
  }));
  const bookingdata = findData?.dataValues;
  if (bookingdata.user_email) {
    await bookingReminderEmail(
      {
        username: bookingdata?.user_name,
        service_title: bookingdata?.service_title,
        schedule_start_date: bookingdata?.schedule_date,
        schedule_start_time: bookingdata.schedule_time,
        booking_number: bookingdata.booking_number,
      },
      !DEBUG_MODE ? bookingdata.user_email : DEBUG_MODE_RECIPIENT
    );
  }
};

export const sendTrainerBookingsEmail = async (booking_id: number) => {
  try {
    const findData = await (<Promise<ISessionEmail>>Session.findOne({
      include: [
        {
          model: AppUser,
          as: 'trainer',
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
        'schedule_date',
        'session_start_time',
        'session_end_time',
        [Sequelize.literal(`"service"."service_title"`), 'service_title'],
        [Sequelize.literal(`"trainer->user_information"."full_name"`), 'trainer_name'],
        [Sequelize.literal(`"trainer->user_information"."email"`), 'trainer_email'],
      ],
      where: { id: booking_id },
    }));

    const bookingdata = findData.dataValues;
    if (bookingdata?.trainer_email) {
      await trainerSessionReminderEmail(
        {
          trainer_name: bookingdata?.trainer_name,
          service_title: bookingdata?.service_title,
          schedule_start_date: bookingdata?.schedule_date,
          schedule_start_time: bookingdata.session_start_time,
          schedule_end_time: bookingdata.session_end_time,
        },
        !DEBUG_MODE ? bookingdata.trainer_email : DEBUG_MODE_RECIPIENT
      );
    }
  } catch (e: any) {
    throw e;
  }
};

export const sessionReminderNotificationForTrainer = async () => {
  try {
    const reminderEventStartTimeConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.ReminderEventAndSession
    );

    if (!(reminderEventStartTimeConfig && reminderEventStartTimeConfig.dataValues)) {
      return resNotFound({
        message: notFoundMessage('Reminder event and session Config'),
      });
    }

    const currentTime = getLocalDate();
    const startTimeFormatted = formatTimeWithOffset(currentTime);

    const whereClause = [
      { '$trainer.deleted$': '0', '$trainer.is_active$': '1' },

      Sequelize.where(
        Sequelize.literal(`sessions.schedule_date + (sessions.session_start_time::time)::interval`),
        {
          [Op.gte]: Sequelize.literal(`NOW()`),
        }
      ),
      Sequelize.where(
        Sequelize.literal(`sessions.schedule_date + (sessions.session_start_time::time)::interval`),
        {
          [Op.lte]: Sequelize.literal(
            `NOW() + INTERVAL '${Number(
              reminderEventStartTimeConfig.dataValues.config_value
            )} hour'`
          ),
        }
      ),
    ];

    const findSubscribedEvents = await (<Promise<ISession[]>>Session.findAll({
      where: whereClause,
      attributes: [
        [Sequelize.literal(`"trainer->token"."fcm_token"`), 'fcm_token'],
        [Sequelize.literal(`"service"."service_title"`), 'service_title'],
        [Sequelize.literal(`"trainer->user_information"."full_name"`), 'trainer_name'],
        'session_start_time',
        'id',
      ],

      include: [
        {
          model: AppUser,
          as: 'trainer',
          attributes: [],
          include: [
            {
              model: NotificationTokens,
              as: 'token',
              attributes: [],
            },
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
    }));

    let message: string;

    if (findSubscribedEvents && findSubscribedEvents.length > 0) {
      findSubscribedEvents.forEach(async (item) => {
        const hoursDifference = calculateTimeDifference(
          startTimeFormatted,
          item.dataValues.session_start_time
        );

        if (hoursDifference.hours > 0) {
          message = prepareMessageFromParams(SESSION_REMINDER_MESSAGE, [
            ['hours', hoursDifference.hours.toString()],
          ]);

          if (hoursDifference.hours > 1) {
            message += 's'; // Pluralize "hour" if more than 1 hour
          }
          if (hoursDifference.minutes > 0) {
            message += ` and ${hoursDifference.minutes} minute`;
            if (hoursDifference.minutes > 1) {
              message += 's'; // Pluralize "minute" if more than 1 minute
            }
          }
        } else if (hoursDifference.minutes > 0) {
          message = prepareMessageFromParams(SESSION_REMINDER_MINUTES, [
            ['minutes', hoursDifference.minutes.toString()],
          ]);

          if (hoursDifference.minutes > 1) {
            message += 's'; // Pluralize "minute" if more than 1 minute
          }
        } else {
          message = SESSION_ABOUT_TO_START;
        }

        if (item.dataValues.fcm_token) {
          sendPushNotificationToTokens(
            [item.dataValues.fcm_token],
            SESSION_REMINDER + item.dataValues.service_title,
            message
          );
        }
        await sendTrainerBookingsEmail(item.id);
      });
    }

    return resSuccess({ data: findSubscribedEvents });
  } catch (e) {
    saveInternalErrorLogs({ error: e, fn: 'sessionReminderNotificationForTrainer' });
  }
};

export const sendSessionsEmail = async (session_id: number, isReminder = false) => {
  const findData = await (<Promise<ISessionEmail>>Session.findOne({
    include: [
      {
        model: AppUser,
        as: 'trainer',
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
      'schedule_date',
      'session_start_time',
      'session_end_time',
      'booking_number',
      [Sequelize.literal(`"service"."service_title"`), 'service_title'],
      [Sequelize.literal(`"trainer->user_information"."full_name"`), 'trainer_name'],
      [Sequelize.literal(`"trainer->user_information"."email"`), 'trainer_email'],
    ],
    where: { id: session_id },
  }));
  const sessionData = findData?.dataValues;
  if (sessionData.trainer_email) {
    await trainerSessionReminderEmail(
      {
        trainer_name: sessionData?.trainer_name,
        service_title: sessionData?.service_title,
        schedule_start_date: sessionData?.schedule_date,
        schedule_start_time: sessionData.session_start_time,
        schedule_end_time: sessionData.session_end_time,
      },
      !DEBUG_MODE ? sessionData.trainer_email : DEBUG_MODE_RECIPIENT
    );
  }
};

export const meetingLinkExpiryReminder = async () => {
  try {
    const whereClause = {
      expiry_date: {
        [Op.lte]: Sequelize.literal(
          `NOW() + INTERVAL '${Number(MEETING_EXPIRY_NOTIFICATION_SEND_DAYS)} days'`
        ),
      },
      '$trainer.deleted$': '0',
      '$trainer.is_active$': '1',
    };

    const meetingDetailsWithExpiringLinks = await (<Promise<IMeetingDetails[]>>(
      MeetingDetails.findAll({
        where: whereClause,
        attributes: [
          'id',
          'expiry_date',
          'meeting_link',
          [Sequelize.literal(`"trainer->token"."fcm_token"`), 'fcm_token'],
          [Sequelize.literal(`"trainer->user_information"."full_name"`), 'trainer_name'],
          [Sequelize.literal(`"trainer->user_information"."email"`), 'trainer_email'],
        ],
        include: [
          {
            model: AppUser,
            as: 'trainer',
            attributes: [],
            include: [
              {
                model: NotificationTokens,
                as: 'token',
                attributes: ['fcm_token'],
              },
              {
                model: UserInformation,
                attributes: [],
              },
            ],
          },
        ],
      })
    ));

    const today = getLocalDate().setHours(0, 0, 0, 0);
    let expiryDate, expiryStatus, expireDays;

    meetingDetailsWithExpiringLinks.forEach((item) => {
      expiryDate = new Date(item.dataValues.expiry_date).setHours(0, 0, 0, 0);
      expiryStatus = expiryDate < today ? EXPIRED : EXPIRING;
      expireDays = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

      if (item.dataValues.fcm_token) {
        sendPushNotificationToTokens(
          [item.dataValues.fcm_token],
          MEETING_LINK_EXPIRY_REMINDER,
          prepareMessageFromParams(MEETING_LINK_EXPIRY_DATE, [
            ['date', item.expiry_date.toDateString()],
          ])
        );
      }

      trainerMeetingLinkExpiryReminderEmail(
        {
          trainer_name: item.dataValues.trainer_name,
          meeting_link: item.dataValues.meeting_link,
          expiry_date: item.dataValues.expiry_date.toDateString(),
          expiry_status: expiryStatus,
          expireDays: expireDays,
        },
        !DEBUG_MODE ? item.dataValues.trainer_email : DEBUG_MODE_RECIPIENT
      );
    });

    return resSuccess({ data: meetingDetailsWithExpiringLinks });
  } catch (e) {
    saveInternalErrorLogs({ error: e, fn: 'meetingLinkExpiryReminder' });
  }
};
