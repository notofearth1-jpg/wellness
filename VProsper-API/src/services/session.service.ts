import { Request } from 'express';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { BOOKING_STATUS, ENTITY_TYPE_LABEL_FOR_MEDIA, STATIC_ROLE } from '../utils/app-enumeration';
import Session, { ISessionInstance } from '../model/session.model';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import AppUser, { AppUserInstance } from '../model/app-user.model';
import { Includeable, Op, Order, QueryTypes, Sequelize, WhereOptions } from 'sequelize';
import UserInformation from '../model/user-information.model';
import Service, { IServiceInstance } from '../model/service.model';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import Booking, { IBookingInstance } from '../model/booking.model';
import AppMedia, { EntityType } from '../model/app-media.model';
import {
  INVALID_OTP,
  ONLY_OFFLINE_SESSION_CAN_START,
  OTP_EXPIRED,
  OTP_RESEND_MAX_LIMIT_EXCCEDED,
  SESSION_ALREADY_END,
  SESSION_ALREADY_START,
  SESSION_NOT_STARTED,
  UNPROCESSABLE_ENTITY_CODE,
  notFoundMessage,
} from '../utils/app-messages';
import dbContext from '../config/dbContext';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';
import { sendTwoFactorOtp, verifyTwoFactorOtp } from '../helpers/sms-helper';
import { MAX_OTP_REJECTION_COUNT, MAX_RESEND_OTP_COUNT } from '../utils/app-constants';
import { DEBUG_MODE } from '../config/env.var';
import MeetingDetails from '../model/meeting-details.model';

export const getAllSessions = async (req: Request) => {
  try {
    let trainerId;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (tokenRes.role_id === STATIC_ROLE.Trainer) {
      trainerId = tokenRes.id;
    }

    const { orderBy, sortBy, showHistorical, fromDate, toDate, onDate } = req.query;
    const trainerName = req.query.trainerName as string;
    const serviceTitle = req.query.serviceTitle as string;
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

    const sessionEndDateStr = `("sessions"."schedule_date" + 
    (CASE WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
      WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
      WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
      WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
    end))::DATE`;
    const sessionEndDateLiteral = Sequelize.literal(sessionEndDateStr);

    const sessionWhere: WhereOptions = [
      { deleted: '0' },
      trainerId ? { trainer_id: trainerId } : {},
      onDate
        ? Sequelize.where(Sequelize.literal(`'${onDate}'`), {
            [Op.between]: [Sequelize.col('"sessions"."schedule_date"'), sessionEndDateLiteral],
          })
        : {},
      fromDate ? Sequelize.where(sessionEndDateLiteral, { [Op.gte]: fromDate }) : {},
      toDate
        ? Sequelize.where(Sequelize.col('"sessions"."schedule_date"'), { [Op.lte]: toDate })
        : {},
      trainerName
        ? Sequelize.where(Sequelize.col('"trainer->UI"."full_name"'), {
            [Op.iLike]: '%' + sanitizeSearchText(trainerName) + '%',
          })
        : {},
      serviceTitle
        ? Sequelize.where(Sequelize.col('"service"."service_title"'), {
            [Op.iLike]: '%' + sanitizeSearchText(serviceTitle) + '%',
          })
        : {},
      showHistorical !== 'true'
        ? Sequelize.where(sessionEndDateLiteral, { [Op.gte]: getLocalDate() })
        : {},
    ];

    const sessionCountInclude: Includeable[] = [
      {
        model: AppUser,
        as: 'trainer',
        attributes: [],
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
        as: 'service',
        attributes: [],
        include: [
          {
            model: IntervalUnitTypes,
            attributes: [],
            as: 'interval_unit_types',
          },
        ],
      },
    ];

    const sessionInclude: Includeable[] = [
      ...sessionCountInclude,
      {
        model: Booking,
        as: 'bookings',
        required: false,
        where: [{ booking_status: BOOKING_STATUS.BookingConfirmed }],
        attributes: [],
      },
    ];

    let sessionOrder: Order = [];
    if (sortBy) {
      sessionOrder = [[data.sortBy, data.orderBy]];
    } else {
      sessionOrder = [
        Sequelize.literal(`
          CASE 
            WHEN ${sessionEndDateStr} >= CURRENT_DATE AND "sessions"."schedule_date" <= CURRENT_DATE THEN 0
            WHEN "sessions"."schedule_date" > CURRENT_DATE THEN 1
            ELSE 2
          END ASC,
          CASE 
            WHEN ${sessionEndDateStr} <= CURRENT_DATE THEN "sessions"."schedule_date"
            ELSE NULL
          END ASC,
          CASE 
            WHEN ${sessionEndDateStr} > CURRENT_DATE THEN "sessions"."schedule_date"
            ELSE NULL
          END DESC,
          session_start_time ASC
        `),
      ];
    }

    const sessionGroup = [
      '"sessions"."id"',
      '"service"."id"',
      '"service->interval_unit_types"."id"',
      '"trainer"."id"',
      '"trainer->UI"."id"',
      '"trainer->MD"."id"',
    ];

    const sessions = await Session.findAll({
      subQuery: false,
      include: sessionInclude,
      where: sessionWhere,
      order: sessionOrder,
      group: sessionGroup,
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      attributes: [
        'id',
        [Sequelize.literal('"sessions"."schedule_date"'), 'session_start_date'],
        [sessionEndDateLiteral, 'session_end_date'],
        'session_start_time',
        'session_end_time',
        'actual_session_start_time',
        'actual_session_end_time',
        'join_url',
        'created_date',
        'trainer_id',
        'session_duration',
        'service_duration',
        [Sequelize.col('"trainer->UI"."full_name"'), 'trainer_name'],
        [Sequelize.col('"trainer->MD"."meeting_link"'), 'meeting_link'],
        'service_id',
        [Sequelize.col('"service"."service_title"'), 'service_title'],
        [Sequelize.col('"service"."is_offline"'), 'is_offline'],
        [Sequelize.literal('count("bookings"."id")::INTEGER'), 'total_bookings'],
        [
          Sequelize.literal(`(SELECT JSON_BUILD_OBJECT(
              'address_label', ADDR.address_label,
              'address_line_1', ADDR.address_line_1,
              'address_line_2', ADDR.address_line_2,
              'address_line_3', ADDR.address_line_3,
              'city', ADDR.city,
              'state_name', ST.state_name,
              'postcode', ADDR.postcode,
              'latitude', ADDR.latitude,
              'longitude', ADDR.longitude
            )
            FROM bookings AS B
            INNER JOIN address AS ADDR ON ADDR.id = B.address_id
            INNER JOIN states AS ST ON ST.id = ADDR.state_id
            WHERE B.booking_status = ${BOOKING_STATUS.BookingConfirmed} AND  B.session_id = sessions.id)`),
          'address',
        ],
      ],
    });

    const totalItems = await Session.count({
      where: sessionWhere,
      include: sessionCountInclude,
    });
    data.totalItems = Number(totalItems);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const sessionDates: any = onDate
      ? await dbContext.query(
          `SELECT COALESCE(json_agg(session_day), '[]'::json) AS session_booked_on
            FROM (
              SELECT date_part('day', GS.DATE) AS session_day
              FROM (
                SELECT SES.schedule_date AS start_date
                  ,(
                    SES.schedule_date + (
                      CASE 
                        WHEN IUT.unit_config_value = 'H'
                          THEN SER.service_duration * INTERVAL '0 days'
                        WHEN IUT.unit_config_value = 'D'
                          THEN (SER.service_duration - 1) * INTERVAL '1 days'
                        WHEN IUT.unit_config_value = 'W'
                          THEN ((SER.service_duration * 7) - 1) * INTERVAL '1 days'
                        WHEN IUT.unit_config_value = 'M'
                          THEN ((SER.service_duration * 30) - 1) * INTERVAL '1 days'
                        END
                      )
                    )::DATE AS end_date
                FROM sessions AS SES
                LEFT JOIN services AS SER ON SER.id = SES.service_id
                LEFT JOIN interval_unit_types AS IUT ON SER.interval_unit_type_id = IUT.id
                WHERE SES.deleted = '0'
                  AND trainer_id = ${trainerId}
                ) AS SLOT
              CROSS JOIN LATERAL generate_series(SLOT.start_date::DATE, SLOT.end_date::DATE, '1 day'::interval) AS GS(DATE)
              WHERE date_part('year', GS.DATE) = date_part('year', '${onDate}'::TIMESTAMP)
                AND date_part('month', GS.DATE) = date_part('month', '${onDate}'::TIMESTAMP)
              GROUP BY date_part('day', GS.DATE)
              ) AS S
            `,
          {
            type: QueryTypes.SELECT,
          }
        )
      : [];

    return resSuccess({
      data: {
        pagination: data,
        item: sessions,
        session_booked_on:
          sessionDates && sessionDates.length > 0 ? sessionDates[0].session_booked_on : [],
      },
    });
  } catch (e) {
    throw e;
  }
};

export const getSessionById = async (req: Request) => {
  try {
    let trainerId;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (tokenRes.role_id === STATIC_ROLE.Trainer) {
      trainerId = tokenRes.id;
    }

    const sessionEndDateLiteral = Sequelize.literal(`(
        SELECT
          ("sessions"."schedule_date" + 
          (CASE WHEN I.unit_config_value='H' THEN  S.service_duration * INTERVAL '1 days'
            WHEN I.unit_config_value='D' THEN  S.service_duration * INTERVAL '1 days'
            WHEN I.unit_config_value='W' THEN  S.service_duration * INTERVAL '7 days'
            WHEN I.unit_config_value='M' THEN  S.service_duration * INTERVAL '30 days'
          end))::DATE
        FROM services AS S
        LEFT JOIN interval_unit_types AS I ON S.interval_unit_type_id=I.id
        WHERE S.id="sessions"."service_id")
      `);

    const session = await Session.findOne({
      include: [
        {
          model: AppUser,
          as: 'trainer',
          attributes: [
            'id',
            [Sequelize.literal('"trainer->UI"."full_name"'), 'trainer_name'],
            [Sequelize.literal('"trainer->pp"."media_url"'), 'trainer_profile_url'],
          ],
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
            {
              model: AppMedia,
              as: 'pp',
              required: false,
              where: { entity_type: EntityType.Profile },
              attributes: [],
            },
          ],
        },
        {
          model: Service,
          as: 'service',
          attributes: [
            'id',
            'service_title',
            'service_duration',
            'is_offline',
            [
              Sequelize.literal('"service->interval_unit_types"."unit_type_text"'),
              'unit_type_text',
            ],
          ],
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
          ],
        },
        {
          model: Booking,
          as: 'bookings',
          required: false,
          where: { booking_status: BOOKING_STATUS.BookingConfirmed },
          attributes: [
            'id',
            'booking_date',
            'user_id',
            [Sequelize.literal('"bookings->user->UI"."full_name"'), 'user_name'],
            [Sequelize.literal('"bookings->user->pp"."media_url"'), 'user_profile_url'],
          ],
          include: [
            {
              model: AppUser,
              as: 'user',
              attributes: [],
              include: [
                {
                  model: UserInformation,
                  as: 'UI',
                  attributes: [],
                },
                {
                  required: false,
                  model: AppMedia,
                  as: 'pp',
                  attributes: [],
                  where: { entity_type: EntityType.Profile },
                },
              ],
            },
          ],
        },
        { model: AppMedia, as: 'SM', attributes: ['media_type', 'media_url', 'media_title'] },
      ],
      where: [
        { id: req.params.session_id, deleted: '0' },
        trainerId ? { trainer_id: trainerId } : {},
      ],
      attributes: [
        'id',
        [Sequelize.literal('"sessions"."schedule_date"'), 'session_start_date'],
        [sessionEndDateLiteral, 'session_end_date'],
        'session_start_time',
        'session_end_time',
        'actual_session_start_time',
        'actual_session_end_time',
        'join_url',
        'created_date',
        'session_duration',
        'service_duration',
      ],
    });

    if (!(session && session.dataValues)) {
      return resNotFound({ message: notFoundMessage('Session') });
    }

    return resSuccess({ data: session });
  } catch (e) {
    throw e;
  }
};

export const getSessionMeeting = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    let session;
    if (tokenRes.role_id === STATIC_ROLE.Trainer) {
      session = await Session.findOne({
        include: [
          {
            model: AppUser,
            as: 'trainer',
            attributes: [],
            include: [
              {
                model: UserInformation,
                as: 'UI',
                attributes: [],
              },
            ],
          },
        ],
        attributes: [
          [Sequelize.literal('session_code'), 'meeting_number'],
          [Sequelize.literal('session_pwd'), 'password'],
          [Sequelize.literal('"trainer->UI"."full_name"'), 'name'],
          [Sequelize.literal('"trainer->UI"."email"'), 'email'],
        ],
        where: {
          id: req.params.session_id,
        },
      });
    } else if (tokenRes.role_id === STATIC_ROLE.Customer) {
      session = await Booking.findOne({
        where: { booking_status: BOOKING_STATUS.BookingConfirmed, user_id: tokenRes.id },
        include: [
          { model: Session, as: 'sessions', attributes: [], where: { id: req.params.session_id } },
          {
            model: AppUser,
            as: 'user',
            attributes: [],
            include: [
              {
                model: UserInformation,
                as: 'UI',
                attributes: [],
              },
            ],
          },
        ],
        attributes: [
          [Sequelize.literal('"sessions"."session_code"'), 'meeting_number'],
          [Sequelize.literal('"sessions"."session_pwd"'), 'password'],
          [Sequelize.literal('"user->UI"."full_name"'), 'name'],
          [Sequelize.literal('"user->UI"."email"'), 'email'],
        ],
      });
    }

    if (!session) {
      return resNotFound({ message: notFoundMessage('Session') });
    }

    return resSuccess({ data: session });
  } catch (e) {
    throw e;
  }
};

interface IOfflineSessionWithBoookingDataValues extends Omit<ISessionInstance, 'dataValues'> {
  bookings: {
    dataValues: IBookingInstance & { user: AppUserInstance };
  }[];
  service: {
    dataValues: IServiceInstance;
  };
}

interface IOfflineSessionWithBoooking extends ISessionInstance {
  dataValues: IOfflineSessionWithBoookingDataValues;
}

export const startOfflineSession = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { otp } = req.body;
    const { session_id: sessionId } = req.params;

    const session = await (<Promise<IOfflineSessionWithBoooking | null>>Session.findOne({
      where: { id: sessionId, trainer_id: tokenRes.id, deleted: '0' },
      include: [
        {
          model: Booking,
          as: 'bookings',
          where: { booking_status: BOOKING_STATUS.BookingConfirmed },
          include: [
            {
              model: AppUser,
              as: 'user',
            },
          ],
        },
        {
          model: Service,
          as: 'service',
        },
      ],
    }));

    if (!(session && session.dataValues)) {
      return resNotFound({ message: notFoundMessage('Session') });
    }

    if (session.dataValues.service.dataValues.is_offline !== '1') {
      return resError({ message: ONLY_OFFLINE_SESSION_CAN_START, code: UNPROCESSABLE_ENTITY_CODE });
    }

    if (session.dataValues.actual_session_start_time) {
      return resError({ message: SESSION_ALREADY_START, code: UNPROCESSABLE_ENTITY_CODE });
    }

    if (session.dataValues.bookings.length === 0) {
      return resNotFound({ message: notFoundMessage('Booking') });
    }

    if (
      (session.dataValues.bookings[0].dataValues.otp_rejection_count || 0) >=
      MAX_OTP_REJECTION_COUNT
    ) {
      return resError({ message: OTP_EXPIRED });
    }

    let is2FactorOtpVerified = false;
    if (!DEBUG_MODE) {
      const resVerifySmsOtp: any = await verifyTwoFactorOtp(
        session.dataValues.bookings[0].dataValues.user.dataValues.username,
        otp
      );
      if (resVerifySmsOtp.data.Status === 'Success') {
        is2FactorOtpVerified = true;
      }
    } else {
      is2FactorOtpVerified = true;
    }

    if (!is2FactorOtpVerified || session.dataValues.bookings[0].dataValues.service_otp !== otp) {
      await Booking.update(
        {
          otp_rejection_count:
            (session.dataValues.bookings[0].dataValues.otp_rejection_count || 0) + 1,
        },
        { where: { id: session.dataValues.bookings[0].dataValues.id } }
      );
      return resError({ message: INVALID_OTP, code: UNPROCESSABLE_ENTITY_CODE });
    }

    await Session.update(
      {
        actual_session_start_time: getLocalDate(),
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      { where: { id: session.dataValues.id } }
    );
    return resSuccess();
  } catch (e) {
    throw e;
  }
};

export const endOfflineSession = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { notes, session_media } = req.body;
    const { session_id: sessionId } = req.params;

    const session = await (<Promise<IOfflineSessionWithBoooking | null>>Session.findOne({
      where: { id: sessionId, trainer_id: tokenRes.id, deleted: '0' },
      include: [
        {
          model: Booking,
          as: 'bookings',
          where: { booking_status: BOOKING_STATUS.BookingConfirmed },
        },
      ],
    }));

    if (!(session && session.dataValues)) {
      return resNotFound({ message: notFoundMessage('Session') });
    }

    if (!session.dataValues.actual_session_start_time) {
      return resError({ message: SESSION_NOT_STARTED, code: UNPROCESSABLE_ENTITY_CODE });
    }

    if (session.dataValues.actual_session_end_time) {
      return resError({ message: SESSION_ALREADY_END, code: UNPROCESSABLE_ENTITY_CODE });
    }

    const sessionMediaValues = await Promise.all(
      session_media.map(async (media: any) => {
        const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
          ENTITY_TYPE_LABEL_FOR_MEDIA.Session,
          session.dataValues.id,
          media.media_url
        );

        return {
          entity_type: EntityType.Session,
          media_type: media.media_type,
          entity_record_id: session.dataValues.id,
          media_url: newMediaUrl,
          media_title: media.media_title,
          created_date: getLocalDate(),
        };
      })
    );

    const trn = await dbContext.transaction();

    try {
      await Session.update(
        {
          actual_session_end_time: getLocalDate(),
          session_notes: notes,
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        { where: { id: session.dataValues.id }, transaction: trn }
      );

      if (sessionMediaValues.length !== 0) {
        await AppMedia.bulkCreate(sessionMediaValues, { transaction: trn });
      }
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

export const sendSessionOTP = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { session_id: sessionId } = req.body;

    const session = await (<Promise<IOfflineSessionWithBoooking | null>>Session.findOne({
      where: { id: sessionId, trainer_id: tokenRes.id, deleted: '0' },
      include: [
        {
          model: Booking,
          as: 'bookings',
          where: { booking_status: BOOKING_STATUS.BookingConfirmed },
          include: [
            {
              model: AppUser,
              as: 'user',
            },
          ],
        },
      ],
    }));

    if (!(session && session.dataValues)) {
      return resNotFound({ message: notFoundMessage('Session') });
    }

    if (session.dataValues.bookings.length === 0) {
      return resNotFound({ message: notFoundMessage('Booking') });
    }

    if (!session.dataValues.bookings[0].dataValues.service_otp) {
      return resNotFound({ message: notFoundMessage('OTP') });
    }

    if ((session.dataValues.bookings[0].dataValues.resend_otp_count || 0) >= MAX_RESEND_OTP_COUNT) {
      return resError({ message: OTP_RESEND_MAX_LIMIT_EXCCEDED });
    }

    await Booking.update(
      {
        resend_otp_count: (session.dataValues.bookings[0].dataValues.resend_otp_count || 0) + 1,
        otp_rejection_count: 0,
      },
      { where: { id: session.dataValues.bookings[0].dataValues.id } }
    );

    if (!DEBUG_MODE) {
      await sendTwoFactorOtp(
        session.dataValues.bookings[0].dataValues.user.dataValues.username,
        session.dataValues.bookings[0].dataValues.service_otp
      );
    }

    return resSuccess();
  } catch (e) {
    throw e;
  }
};
