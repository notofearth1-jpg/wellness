import { Request } from 'express';
import {
  parseInteger,
  getDbFormattedDate,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  getPaymentSummary,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  activeInactiveMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failDeleteMessage,
  failUpdatedMessage,
  notFoundMessage,
  restoredMessage,
  updateMessage,
} from '../utils/app-messages';
import AppMedia, { EntityType } from '../model/app-media.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Events, { ILocation } from '../model/events.model';
import {
  ENTITY_TYPE,
  ENTITY_TYPE_LABEL_FOR_MEDIA,
  STATIC_ROLE,
  SUBSCRIPTION_STATUS,
} from '../utils/app-enumeration';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { getPaymentChargePercentage } from './system-configurations.service';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';
import Address from '../model/address.model';

export const createEvent = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

    const {
      title,
      description,
      event_start_date,
      event_end_date,
      event_start_time,
      event_end_time,
      target_audience,
      is_paid_event,
      registration_fee,
      venue,
      venue_lat,
      venue_long,
      permission_letter_submit_date,
      permission_approval_date,
      is_active,
      events_media,
      registration_required,
      meeting_link,
    } = req.body;

    const existingEvent = await Events.findOne({
      where: {
        title: title,
        deleted: '0',
      },
    });

    if (existingEvent) {
      return resError({
        message: duplicateMessage('Event'),
      });
    }

    const createEvent = await Events.create({
      title: title || '',
      description: description || '',
      event_start_date: event_start_date,
      event_end_date: event_end_date,
      event_start_time: event_start_time || '',
      event_end_time: event_end_time || '',
      target_audience: target_audience,
      is_paid_event: is_paid_event,
      registration_fee: parseInteger(registration_fee),
      venue: venue || '',
      venue_lat: venue_lat || '',
      venue_long: venue_long || '',
      permission_letter_submit_date: permission_letter_submit_date || '',
      permission_approval_date: permission_approval_date || '',
      is_active: is_active || '',
      created_date: getLocalDate(),
      created_by: tokenRes.id,
      registration_required: registration_required,
      meeting_link: meeting_link || null,
    });

    const appMediaData = await Promise.all(
      events_media.map(async (media: any) => {
        const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
          ENTITY_TYPE_LABEL_FOR_MEDIA.Events,
          createEvent.dataValues.id,
          media.media_url
        );

        return {
          entity_type: EntityType.Events,
          entity_record_id: createEvent.dataValues.id,
          media_type: media.media_type || '',
          media_url: newMediaUrl || '',
          media_title: media.media_title || '',
          media_description: media.media_description || '',
          created_date: getLocalDate(),
        };
      })
    );

    const createdAppMedia = await AppMedia.bulkCreate(appMediaData);

    return resSuccess({
      message: createMessage('Event'),
      data: { ...createEvent.dataValues, appMedia: createdAppMedia },
    });
  } catch (error) {
    throw error;
  }
};

const getDistanceBetweenLatlong = (latlongFrom: ILocation, latlongTo: ILocation) => {
  var R = 6371; // Radius of the earth in km
  var dlat = deg2rad(latlongTo.lat - latlongFrom.lat); // deg2rad below
  var dlng = deg2rad(latlongTo.lng - latlongFrom.lng);
  var a =
    Math.sin(dlat / 2) * Math.sin(dlat / 2) +
    Math.cos(deg2rad(latlongFrom.lat)) *
      Math.cos(deg2rad(latlongTo.lat)) *
      Math.sin(dlng / 2) *
      Math.sin(dlng / 2);
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  var d = R * c; // Distance in km
  return Math.round(d);
};
const deg2rad = (deg: any) => {
  return deg * (Math.PI / 180);
};

export const getAllEvents = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let {
      perPageRows,
      currentPage,
      is_active,
      orderBy,
      sortBy,
      event_from_date,
      event_to_date,
      target_audience,
      is_paid_event,
      nbe,
    } = req.query;
    const { query, sd } = req.query;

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

    let userLocation: ILocation;

    const whereClause: WhereOptions = [
      tokenRes?.role_id !== STATIC_ROLE.SuperAdmin
        ? {
            target_audience: {
              [Op.in]: [
                'UT',
                tokenRes.role_id === STATIC_ROLE.Trainer
                  ? 'T'
                  : tokenRes.role_id === STATIC_ROLE.Customer
                  ? 'U'
                  : '',
              ],
            },
            event_end_date: { [Op.gte]: getDbFormattedDate() + 'T00:00:00' },
            event_start_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
          }
        : {},
      tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
        ? {}
        : {
            deleted: {
              [Op.eq]: '0',
            },
          },
      tokenRes?.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: '1' } : {},
      query
        ? {
            [Op.or]: [
              { title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              { description: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
            ],
          }
        : {},
      event_from_date
        ? {
            [Op.or]: [
              { event_start_date: { [Op.gte]: event_from_date + 'T00:00:00' } },
              { event_end_date: { [Op.gte]: event_from_date + 'T00:00:00' } },
              {
                [Op.and]: [
                  { event_start_date: { [Op.gte]: event_from_date + 'T00:00:00' } },
                  { event_end_date: { [Op.is]: null } },
                ],
              },
            ],
          }
        : {},
      event_to_date
        ? {
            [Op.or]: [
              { event_start_date: { [Op.lte]: event_to_date + 'T23:59:59' } },
              { event_end_date: { [Op.lte]: event_to_date + 'T23:59:59' } },
              {
                [Op.and]: [
                  { event_start_date: { [Op.lte]: event_to_date + 'T23:59:59' } },
                  { event_end_date: { [Op.is]: null } },
                ],
              },
            ],
          }
        : {},
      target_audience ? { target_audience: target_audience } : {},
      is_paid_event ? { is_paid_event: is_paid_event } : {},
    ];

    const totalItems = await (<any>Events.count(<any>{
      where: whereClause,
    }));

    data.totalItems = Number(totalItems);

    const findEvents = await Events.findAll({
      include: [
        {
          model: AppUser,
          as: 'CB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'MB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      subQuery: false,
      attributes: [
        'id',
        'title',
        'description',
        'event_start_date',
        'event_end_date',
        'event_start_time',
        'event_end_time',
        'target_audience',
        'is_paid_event',
        'registration_fee',
        'venue',
        'venue_lat',
        'venue_long',
        'permission_letter_submit_date',
        'permission_approval_date',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        'meeting_link',
        [
          Sequelize.literal(
            `(SELECT COALESCE(
              (select 
                json_agg(
                  json_build_object(
                    'entity_type', entity_type,
                    'entity_record_id', entity_record_id,
                    'media_type', media_type, 
                    'media_url', media_url,
                    'media_title', media_title,
                    'media_description', media_description
                  )
                ) from public.app_media where entity_record_id="events"."id" AND entity_type=${EntityType.Events}),
                '[]'::json))`
          ),
          'app_media',
        ],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
        [
          Sequelize.literal(
            tokenRes.id
              ? ` (SELECT CASE
              WHEN COUNT(1) > 0 THEN '1'
              ELSE '0'
             END 
             FROM subscriptions 
             WHERE entity_type = ${ENTITY_TYPE.Event}
             AND events.id = subscriptions.entity_record_id
             AND subscribed_by = ${tokenRes.id} 
             AND subscription_status = ${SUBSCRIPTION_STATUS.SubscriptionConfirmed})`
              : '0'
          ),
          'has_subscribed',
        ],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: whereClause,
    });

    let eventsWithDistance;
    eventsWithDistance = findEvents;

    if (tokenRes.role_id === STATIC_ROLE.Customer && nbe === 'true') {
      const userAddress = await Address.findOne({
        where: { app_user_id: tokenRes.id, is_default: '1' },
        attributes: ['latitude', 'longitude'],
      });

      if (userAddress && userAddress.dataValues.latitude && userAddress.dataValues.longitude) {
        userLocation = {
          lat: userAddress.dataValues.latitude,
          lng: userAddress.dataValues.longitude,
        };

        eventsWithDistance = findEvents
          .map((event) => {
            if (event.venue_lat && event.venue_long) {
              const eventLocation: ILocation = {
                lat: Number(event.venue_lat),
                lng: Number(event.venue_long),
              };
              const distance = getDistanceBetweenLatlong(userLocation, eventLocation);
              return { ...event.get(), distance };
            } else {
              return { ...event.get(), distance: null };
            }
          })
          .sort((a, b) => {
            if (a.distance === null) return 1;
            if (b.distance === null) return -1;
            return a.distance - b.distance;
          });
      }
    }

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: eventsWithDistance },
    });
  } catch (e) {
    throw e;
  }
};

export const updateEvent = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

    const eventId = req.params.id; // Assuming the event ID is passed as a parameter in the request URL

    const {
      title,
      description,
      event_start_date,
      event_end_date,
      event_start_time,
      event_end_time,
      target_audience,
      is_paid_event,
      registration_fee,
      venue,
      venue_lat,
      venue_long,
      permission_letter_submit_date,
      permission_approval_date,
      is_active,
      registration_required,
      meeting_link,
    } = req.body;

    // Check if the event exists
    const existingEvent = await Events.findByPk(eventId);

    if (!existingEvent) {
      return resError({
        message: notFoundMessage('Event'),
      });
    }

    // Update the event properties
    const [rowsaffected] = await Events.update(
      {
        title: title || existingEvent.title,
        description: description || existingEvent.description,
        event_start_date: event_start_date || existingEvent.event_start_date,
        event_end_date: event_end_date || existingEvent.event_end_date,
        event_start_time: event_start_time || existingEvent.event_start_time,
        event_end_time: event_end_time || existingEvent.event_end_time,
        target_audience: target_audience || existingEvent.target_audience,
        is_paid_event: is_paid_event || existingEvent.is_paid_event,
        registration_fee: parseInteger(registration_fee),
        venue: venue || existingEvent.venue,
        venue_lat: venue_lat,
        venue_long: venue_long,
        permission_letter_submit_date:
          permission_letter_submit_date || existingEvent.permission_letter_submit_date,
        permission_approval_date:
          permission_approval_date || existingEvent.permission_approval_date,
        is_active: is_active || existingEvent.is_active,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
        registration_required: registration_required,
        meeting_link: meeting_link || null,
      },
      {
        where: {
          id: eventId,
        },
      }
    );

    // Update or create the associated media records
    let createdAppMedia: any[] = [];

    if (Array.isArray(req.body.events_media) && req.body.events_media.length > 0) {
      const appMediaData = req.body.events_media.map((media: any) => ({
        entity_type: EntityType.Events,
        media_type: media.media_type || '',
        entity_record_id: eventId,
        media_url: media.media_url || '',
        media_title: media.media_title || '',
        media_description: media.media_description || '',
        created_date: getLocalDate(),
        modified_date: getLocalDate(),
      }));

      // Delete existing media records associated with this event
      await AppMedia.destroy({
        where: {
          entity_type: EntityType.Events,
          entity_record_id: eventId,
        },
      });

      // Create new media records
      createdAppMedia = await AppMedia.bulkCreate(appMediaData);
    } else {
      // If events_media is not defined or empty, set createdAppMedia to an empty array
      createdAppMedia = [];
      await AppMedia.destroy({
        where: {
          entity_type: EntityType.Events,
          entity_record_id: eventId,
        },
      });
    }

    if (rowsaffected === 1) {
      const updatedEvent = await Events.findByPk(eventId);
      return resSuccess({
        message: updateMessage('Event'),
        data: { ...updatedEvent?.dataValues, createdAppMedia },
      });
    } else {
      return resError({
        message: failUpdatedMessage('Event'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const getEventById = async (req: any) => {
  try {
    const EventId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { sp } = req.query;

    if (!EventId) {
      return resError({
        message: RequireMessage('Event Id'),
      });
    }

    const transactionChargePercentage = await getPaymentChargePercentage();

    const findEvent = await Events.findOne({
      include: [
        {
          model: AppMedia,
          attributes: [
            'entity_type',
            'entity_record_id',
            'media_type',
            'media_url',
            'media_title',
            'media_description',
          ],
          where: {
            entity_type: EntityType.Events,
            entity_record_id: { [Op.eq]: Sequelize.col('"events"."id"') },
            deleted: '0',
          },
          required: false,
        },
      ],
      where: [
        { id: EventId },
        sp && sp === 'true' ? {} : { deleted: '0' },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin
            ? !(sp && sp === 'true')
              ? { is_active: { [Op.eq]: '1' } }
              : {}
            : {}),
        },
      ],
      attributes: [
        'id',
        'title',
        'description',
        'event_start_date',
        'event_end_date',
        'event_start_time',
        'event_end_time',
        'target_audience',
        'is_paid_event',
        'registration_fee',
        'venue',
        'venue_lat',
        'venue_long',
        'permission_letter_submit_date',
        'permission_approval_date',
        'is_active',
        'venue_long',
        'meeting_link',
        [
          Sequelize.literal(
            tokenRes.id
              ? ` (SELECT CASE
              WHEN COUNT(1) > 0 THEN '1'
              ELSE '0'
             END 
             FROM subscriptions 
             WHERE entity_type = ${ENTITY_TYPE.Event}
             AND events.id = subscriptions.entity_record_id
             AND subscribed_by = ${tokenRes.id}
             AND subscription_status = ${SUBSCRIPTION_STATUS.SubscriptionConfirmed})`
              : '0'
          ),
          'has_subscribed',
        ],
        'registration_required',
        [
          Sequelize.literal(
            `(SELECT ${
              transactionChargePercentage && transactionChargePercentage > 0
                ? 'registration_fee * ' + transactionChargePercentage / 100 + ' )'
                : '0.00'
            }`
          ),
          'transaction_charge',
        ],
        [Sequelize.literal(`(SELECT 0.00)`), 'tax'],
        [
          Sequelize.literal(
            `(SELECT CASE
              WHEN COUNT(1) > 0 THEN '1'
              ELSE '0'
            END
            FROM event_registrations
            WHERE event_id = ${EventId}
            AND app_user_id = ${tokenRes.id})`
          ),
          'is_register',
        ],
      ],
    });

    if (!(findEvent && findEvent.dataValues)) {
      return resNotFound({ message: notFoundMessage('Event') });
    }

    let resPaymentSummary;
    if (findEvent.dataValues.registration_fee && tokenRes.role_id !== STATIC_ROLE.SuperAdmin) {
      resPaymentSummary = await getPaymentSummary({
        cost: findEvent.dataValues.registration_fee,
        discount_cost: null,
        user_id: tokenRes.id,
      });

      if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resPaymentSummary;
      }
    }

    return resSuccess({
      data: {
        ...findEvent.dataValues,
        payment_summary: resPaymentSummary ? resPaymentSummary.data : null,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const deleteEvent = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

    const EventId = req.params.id;

    if (!EventId) {
      return resError({
        message: RequireMessage('Event Id'),
      });
    }

    const existingEvent = await Events.findByPk(EventId);

    if (!existingEvent) {
      return resError({
        message: notFoundMessage('Event'),
      });
    }

    // Delete associated AppMedia records
    // Commented below code as image records are needed for past events in user subscription history
    // await AppMedia.destroy({
    //   where: {
    //     entity_record_id: EventId,
    //     entity_type: EntityType.Events,
    //   },
    // });

    const update = await Events.update(
      {
        deleted: existingEvent.deleted === '1' ? '0' : '1',
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: EventId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message:
          existingEvent.deleted === '1'
            ? restoredMessage(`Event [${existingEvent.dataValues.title}]`)
            : deleteMessage('Event'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Event'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeEvent = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

    const findService = await Events.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findService) {
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active } = req.body;
    const activeService = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const ActService = await Events.update(activeService, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: ActService,
      message: activeInactiveMessage('Event', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};
