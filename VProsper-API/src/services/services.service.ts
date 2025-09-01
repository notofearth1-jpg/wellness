import { query, Request } from 'express';
import {
  calculateAge,
  parseInteger,
  getDbFormattedDate,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  getPaymentSummary,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  MIN_MAX_VALIDATION,
  NOT_FOUND,
  RequireMessage,
  SERVICE_HAS_BOOKING,
  SERVICE_HAS_SESSION,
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
import Service from '../model/service.model';
import AppMedia, { EntityType } from '../model/app-media.model';
import { uploadImage } from './upload.service';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import {
  AGE_RESULT_TYPE,
  BOOKING_STATUS,
  ENTITY_TYPE_LABEL_FOR_MEDIA,
  SERVICE_FOR_GENDER,
  SERVICE_TYPE,
  STATIC_ROLE,
} from '../utils/app-enumeration';
import TimeSlot from '../model/time-slot.model';
import { SERVICE_FOR_GENDER_ID, SERVICE_FOR_GENDER_LABEL } from '../utils/app-constants';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';
import ServiceCourseContent from '../model/service-course-content.model';
import Booking from '../model/booking.model';
import Session from '../model/session.model';
import ServiceCategory from '../model/service-category.model';

export const checkCanServiceUpdate = async (serviceId: number) => {
  try {
    const availableBookings = await Booking.findOne({
      attributes: ['id'],
      where: [
        { service_id: serviceId, booking_status: BOOKING_STATUS.BookingConfirmed },
        Sequelize.literal(
          `NOW() < "bookings"."schedule_date" + ((INTERVAL '1 days') * ("bookings"."service_duration" - 1)) + "bookings"."schedule_time" + ((INTERVAL '1 minutes') * "bookings"."session_duration")`
        ),
      ],
    });

    if (availableBookings && availableBookings.dataValues) {
      return resError({
        message: SERVICE_HAS_BOOKING,
      });
    }

    const availableSessions = await Session.findOne({
      attributes: ['id'],
      where: [
        { service_id: serviceId, deleted: '0' },
        Sequelize.literal(
          `NOW() < "sessions"."schedule_date" + ((INTERVAL '1 days') * ("sessions"."service_duration" - 1)) + "sessions"."session_start_time" + ((INTERVAL '1 minutes') * "sessions"."session_duration")`
        ),
      ],
    });

    if (availableSessions && availableSessions.dataValues) {
      return resError({
        message: SERVICE_HAS_SESSION,
      });
    }

    return resSuccess();
  } catch (e) {
    throw e;
  }
};

export const createService = async (req: Request) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  try {
    const {
      service_title,
      service_desc,
      service_pros,
      service_precautions,
      service_other_notes,
      service_tags,
      feedback_tags,
      service_params,
      service_age_min_criteria,
      service_age_max_criteria,
      service_for_gender,
      service_cost,
      service_discounted_price,
      service_duration,
      // interval_unit_type_id = 1,
      service_days,
      cancellation_cutoff_time_hours,
      service_category_id,
      service_sub_category_id,
      service_media,
      publish_date,
      is_active,
      is_published,
      is_offline,
      session_duration,
      is_peer_to_peer,
      is_gender_specific,
      free_attempt,
    } = req.body;

    const existingService = await Service.findOne({
      where: {
        service_title: service_title,
        service_category_id: service_category_id,
        service_sub_category_id: service_sub_category_id,
        deleted: '0',
      },
    });

    if (existingService) {
      return resError({
        message: duplicateMessage('Service'),
      });
    }

    // Validate age criteria
    if (service_age_min_criteria > service_age_max_criteria) {
      return resError({
        message: MIN_MAX_VALIDATION,
      });
    }

    const createService = await Service.create({
      session_duration: session_duration,
      service_title: service_title,
      service_desc: service_desc,
      service_pros: service_pros || [],
      service_precautions: service_precautions || [],
      service_tags: service_tags,
      feedback_tags: feedback_tags,
      service_other_notes: service_other_notes || [],
      service_params: service_params || [],
      service_age_min_criteria: service_age_min_criteria,
      service_age_max_criteria: service_age_max_criteria,
      service_for_gender: service_for_gender,
      service_cost: service_cost,
      service_discounted_price: parseInteger(service_discounted_price),
      service_duration: service_duration,
      interval_unit_type_id: 1,
      service_days: service_days || [],
      cancellation_cutoff_time_hours: cancellation_cutoff_time_hours,
      service_category_id: service_category_id,
      service_sub_category_id: service_sub_category_id,
      publish_date: publish_date,
      is_active: is_active,
      is_published: is_published,
      is_offline: is_offline,
      created_by: tokenRes.id,
      created_date: getLocalDate(),
      is_peer_to_peer: is_peer_to_peer,
      is_gender_specific: is_gender_specific,
      free_attempt: free_attempt,
    });

    const appMediaData = await Promise.all(
      service_media.map(async (media: any) => {
        const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
          ENTITY_TYPE_LABEL_FOR_MEDIA.Services,
          createService.dataValues.id,
          media.media_url
        );

        return {
          entity_type: EntityType.Services,
          entity_record_id: createService.dataValues.id,
          media_type: media.media_type || '',
          media_url: newMediaUrl || '',
          media_title: media.media_title || '',
          media_description: media.media_description || '',
          created_date: getLocalDate(),
          modified_date: getLocalDate(),
        };
      })
    );

    const createdAppMedia = await AppMedia.bulkCreate(appMediaData);

    return resSuccess({
      message: createMessage('Service'),
      data: { ...createService, appMedia: createdAppMedia },
    });
  } catch (error) {
    throw error;
  }
};

export const getAllService = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { query, sd, type, all } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    let data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    if (all && all === 'true') perPageRows = 20;
    if (type === SERVICE_TYPE.Free && all === 'true') perPageRows = 1000;

    const whereClause = [
      type
        ? {
            id: {
              [Op.in]: [
                Sequelize.literal(
                  `(SELECT service_id FROM get_service_ids('${type}',${
                    tokenRes.id ? tokenRes.id : null
                  },'${all && all === 'true' ? 1 : 0}'))`
                ),
              ],
            },
          }
        : {},
      tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
        ? {}
        : { deleted: '0' },
      tokenRes.role_id !== STATIC_ROLE.SuperAdmin
        ? {
            is_active: { [Op.eq]: '1' },
            is_published: '1',
            publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
          }
        : {},
      query
        ? {
            [Op.or]: [
              { service_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              { service_desc: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
            ],
          }
        : {},
    ];

    const totalItems = await (<any>Service.count({
      where: whereClause,
    }));

    data.totalItems = Number(totalItems);

    const findService = await Service.findAll({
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
        'service_title',
        'service_desc',
        'service_cost',
        'service_discounted_price',
        'service_duration',
        'created_date',
        'modified_date',
        'is_active',
        'deleted',
        'is_published',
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
                ) from public.app_media where entity_record_id="services"."id" AND entity_type=${EntityType.Services}),
                '[]'::json))`
          ),
          'app_media',
        ],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
        [
          Sequelize.literal(`(SELECT json_agg(to_jsonb(s)) from 
          (select
            sum(ratings)/count(1)*1.00 average_rating,
            count(1)::integer total_reviews	
          from 
            service_ratings 
          where 
            service_ratings.service_id = "services"."id"
          group by
            service_ratings.service_id
          ) s
        )`),
          'service_rating',
        ],
        'is_gender_specific',
        'is_peer_to_peer',
      ],

      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: whereClause,
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findService },
    });
  } catch (e) {
    throw e;
  }
};

export const getAllServiceById = async (req: any) => {
  try {
    const serviceId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!serviceId) {
      return resError({
        message: RequireMessage('serviceId Id'),
      });
    }

    const findService = await Service.findOne({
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
            entity_type: EntityType.Services,
            entity_record_id: { [Op.eq]: Sequelize.col('"services"."id"') },
            deleted: '0',
          },
          required: false,
        },
        {
          model: IntervalUnitTypes,
          attributes: ['unit_type_text', 'id'],
          as: 'interval_unit_types',
        },
        {
          required: false,
          model: ServiceCourseContent,
          as: 'SCC',
          attributes: ['id', 'content_title', 'content_desc', 'content_delivery_time'],
          where: { deleted: '0', is_active: '1' },
        },
      ],
      where: {
        id: serviceId,
        deleted: '0',
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin
          ? {
              is_active: '1',
              is_published: '1',
              publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
            }
          : {}),
      },
      attributes: [
        'id',
        'service_title',
        'service_desc',
        'service_pros',
        'service_precautions',
        'service_other_notes',
        'service_tags',
        'feedback_tags',
        'service_params',
        'service_age_min_criteria',
        'service_age_max_criteria',
        'service_for_gender',
        'service_cost',
        'service_discounted_price',
        'service_duration',
        'session_duration',
        'interval_unit_type_id',
        'service_days',
        'cancellation_cutoff_time_hours',
        'service_category_id',
        'service_sub_category_id',
        'is_offline',
        'is_active',
        'is_published',
        'created_date',
        'modified_date',
        'publish_date',
        'created_by',
        'modified_by',
        'is_peer_to_peer',
        'is_gender_specific',
        'free_attempt',
        [
          Sequelize.literal(`
            CASE 
              WHEN EXISTS (
                    SELECT *
                    FROM sessions 
                    where sessions.service_id="services"."id" 
                      and now() < sessions.schedule_date + (interval '1 days' * (sessions.service_duration - 1)) + sessions.session_end_time
                      and sessions.deleted='0'
                    )
              THEN '1' 
              ELSE '0' 
            END
          `),
          'has_incomplete_session',
        ],
      ],
    });

    return resSuccess({
      data: findService,
    });
  } catch (e) {
    throw e;
  }
};

export const getAllServiceBySubcategory = async (req: any) => {
  try {
    const subcategoryId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    let where: WhereOptions = [
      {
        deleted: '0',
        is_active: '1',
        is_published: '1',
        publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
        service_sub_category_id: subcategoryId,
      },
    ];

    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      const userInfo = await UserInformation.findOne({
        where: {
          app_user_id: tokenRes.id,
        },
      });
      if (userInfo && userInfo.dataValues) {
        if (userInfo.dataValues.dob) {
          const dobParts = userInfo.dataValues.dob.split('/').map(Number);
          const age = calculateAge(
            new Date(dobParts[2], dobParts[1] - 1, dobParts[0]),
            AGE_RESULT_TYPE.Years
          );
          where = [
            ...where,
            {
              service_age_min_criteria: {
                [Op.or]: {
                  [Op.lte]: age,
                  [Op.is]: null,
                },
              },
              service_age_max_criteria: {
                [Op.or]: {
                  [Op.gte]: age,
                  [Op.is]: null,
                },
              },
            },
          ];
        }
        if (
          userInfo.dataValues.gender_id &&
          userInfo.dataValues.gender_id !== SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Both]
        ) {
          where = [
            ...where,
            {
              service_for_gender: {
                [Op.or]: {
                  [Op.in]: [
                    SERVICE_FOR_GENDER.Both,
                    userInfo.dataValues.gender_id === SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Male]
                      ? SERVICE_FOR_GENDER.Male
                      : SERVICE_FOR_GENDER.Female,
                  ],
                  [Op.is]: null,
                },
              },
            },
          ];
        }
      }
    }

    const findService = await Service.findAll({
      attributes: [
        'id',
        'service_title',
        'service_cost',
        [
          Sequelize.fn(
            'CONCAT',
            Sequelize.col('"services"."service_duration"'),
            ' ',
            Sequelize.col('"interval_unit_types"."unit_type_text"')
          ),
          'duration',
        ],
        [
          Sequelize.literal(
            `(SELECT CASE WHEN COUNT(1) > 0 THEN '1' ELSE '0' END FROM public.favorites where is_fav = '1' and entity_type = 1 and entity_id = "services"."id" and user_id = ${tokenRes.id})`
          ),
          'is_fav',
        ],
      ],
      include: [
        {
          model: AppMedia,
          attributes: ['media_url'],
          where: {
            entity_type: EntityType.Services,
            entity_record_id: { [Op.eq]: Sequelize.col('"services"."id"') },
            deleted: '0',
          },
          required: false,
        },
        {
          model: IntervalUnitTypes,
          attributes: [],
          as: 'interval_unit_types',
        },
      ],
      where: where,
    });

    return resSuccess({
      data: findService,
    });
  } catch (e) {
    throw e;
  }
};

export const updateService = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const ServiceId = req.params.id;
    const {
      // Destructure request body
      service_title,
      service_desc,
      service_pros,
      service_precautions,
      service_other_notes,
      service_tags,
      feedback_tags,
      service_params,
      service_age_min_criteria,
      service_age_max_criteria,
      service_for_gender,
      service_cost,
      service_discounted_price,
      service_duration,
      service_days,
      cancellation_cutoff_time_hours,
      service_category_id,
      service_sub_category_id,
      service_media,
      publish_date,
      is_active,
      is_published,
      is_offline,
      session_duration,
      is_peer_to_peer,
      is_gender_specific,
      free_attempt,
    } = req.body;

    if (!ServiceId) {
      // Use return statement for early exit
      return resError({
        message: RequireMessage('Service Id'),
      });
    }

    const existingService = await Service.findByPk(ServiceId);

    if (!existingService) {
      return resError({
        message: notFoundMessage('Service'),
      });
    }

    // VP-404 now can update some fields which are not create any issue if we change
    // const canUpdate = await checkCanServiceUpdate(existingService.dataValues.id);
    // if (canUpdate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
    //   return canUpdate;
    // }

    const duplicateService = await Service.findOne({
      where: {
        id: { [Op.ne]: existingService.dataValues.id },
        service_title: { [Op.iLike]: service_title },
        service_category_id: service_category_id,
        service_sub_category_id: service_sub_category_id,
        deleted: '0',
      },
    });

    if (duplicateService) {
      return resError({
        message: duplicateMessage('Service'),
      });
    }

    // Validate age criteria
    if (service_age_min_criteria > service_age_max_criteria) {
      return resError({
        message: MIN_MAX_VALIDATION,
      });
    }

    // Update Service
    const [updateCount] = await Service.update(
      {
        session_duration: session_duration || existingService.session_duration,
        service_title: service_title || existingService.service_title,
        service_desc: service_desc || existingService.service_desc,
        service_pros: service_pros || existingService.service_pros,
        service_precautions: service_precautions || existingService.service_precautions,
        service_tags: service_tags || existingService.service_tags,
        feedback_tags: feedback_tags || existingService.feedback_tags,
        service_other_notes: service_other_notes || existingService.service_other_notes,
        service_params: service_params || existingService.service_params,
        service_age_min_criteria: service_age_min_criteria,
        service_age_max_criteria: service_age_max_criteria,
        service_for_gender: service_for_gender || existingService.service_for_gender,
        service_cost: service_cost,
        service_discounted_price: parseInteger(service_discounted_price),
        service_duration: service_duration || existingService.service_duration,
        interval_unit_type_id: 1,
        service_days: service_days || existingService.service_days,
        cancellation_cutoff_time_hours: parseInteger(cancellation_cutoff_time_hours),
        service_category_id: service_category_id || existingService.service_category_id,
        service_sub_category_id: service_sub_category_id || existingService.service_sub_category_id,
        publish_date: publish_date || existingService.publish_date,
        is_active: is_active || existingService.is_active,
        is_published: is_published || existingService.is_published,
        is_offline: is_offline || existingService.is_offline,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
        is_peer_to_peer: is_peer_to_peer || existingService.is_peer_to_peer,
        is_gender_specific: is_gender_specific || existingService.is_gender_specific,
        free_attempt: free_attempt,
      },
      {
        where: {
          id: ServiceId,
        },
      }
    );

    // Update AppMedia

    const appMediaData = service_media?.map((media: any) => ({
      entity_type: EntityType.Services,
      media_type: media.media_type || '',
      entity_record_id: ServiceId,
      media_url: media.media_url || '',
      media_title: media.media_title || '',
      media_description: media.media_description || '',
      created_date: getLocalDate(),
      modified_date: getLocalDate(),
    }));

    // Delete existing AppMedia records
    await AppMedia.destroy({
      where: {
        entity_record_id: ServiceId,
        entity_type: EntityType.Services,
      },
    });

    const createdAppMedia = await AppMedia.bulkCreate(appMediaData);

    if (updateCount === 1) {
      const updatedService = await Service.findByPk(ServiceId);
      return resSuccess({
        message: updateMessage('Service'),
        data: { ...updatedService, createdAppMedia },
      });
    } else {
      return resError({
        message: failUpdatedMessage('Service'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const deleteService = async (req: Request) => {
  try {
    const ServiceId = req.params.id;

    if (!ServiceId) {
      return resError({
        message: RequireMessage('Service Id'),
      });
    }

    const existingService = await Service.findByPk(ServiceId);

    if (!existingService) {
      return resError({
        message: notFoundMessage('Service'),
      });
    }

    // Delete associated AppMedia records
    await AppMedia.destroy({
      where: {
        entity_record_id: ServiceId,
        entity_type: EntityType.Services,
      },
    });

    const update = await Service.update(
      {
        deleted: existingService.deleted === '1' ? '0' : '1',
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: ServiceId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message:
          existingService.deleted === '1'
            ? restoredMessage(`Service [${existingService.service_title}]`)
            : deleteMessage('Service'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Service'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeService = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findService = await Service.findOne({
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
    const ActService = await Service.update(activeService, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: ActService,
      message: activeInactiveMessage('Offering', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};

export const getServiceScheduleInfo = async (req: Request) => {
  try {
    const serviceScheduleInfo = await Service.findOne({
      attributes: [
        'service_title',
        'service_duration',
        'service_days',
        'service_age_min_criteria',
        'service_age_max_criteria',
        'is_offline',
        'is_peer_to_peer',
        'is_gender_specific',
        'session_duration',
        'is_active',
        'is_published',
        [
          Sequelize.literal(
            `(CASE service_for_gender 
              WHEN '${SERVICE_FOR_GENDER.Male}' THEN '${
              SERVICE_FOR_GENDER_LABEL[SERVICE_FOR_GENDER.Male]
            }'
              WHEN '${SERVICE_FOR_GENDER.Female}' THEN '${
              SERVICE_FOR_GENDER_LABEL[SERVICE_FOR_GENDER.Female]
            }'
              WHEN '${SERVICE_FOR_GENDER.Both}' THEN '${
              SERVICE_FOR_GENDER_LABEL[SERVICE_FOR_GENDER.Both]
            }'
              ELSE 'Unknown' 
            END)`
          ),
          'service_for_gender_label',
        ],
        [Sequelize.literal('"time_slots"."slot"'), 'slot'],
        [Sequelize.literal('"interval_unit_types"."unit_type_text"'), 'unit_type_text'],
      ],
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
      where: { id: req.params.service_id },
    });

    if (!(serviceScheduleInfo && serviceScheduleInfo.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service schedule') });
    }

    return resSuccess({ data: serviceScheduleInfo });
  } catch (e) {
    throw e;
  }
};

export const getCostSummaryForService = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const serviceForBooking = await Service.findOne({
      where: {
        id: req.params.service_id,
        deleted: '0',
        is_active: '1',
        is_published: '1',
      },
    });

    if (!(serviceForBooking && serviceForBooking.dataValues)) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    const resPaymentSummary = await getPaymentSummary({
      cost: serviceForBooking.dataValues.service_cost,
      discount_cost: serviceForBooking.dataValues.service_discounted_price,
      user_id: tokenRes.id,
    });

    if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resPaymentSummary;
    }

    return resSuccess({
      data: resPaymentSummary.data,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllServiceByCategory = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { SCI } = req.query;

    let userAge: number | null = null;
    let userGenderConditions: string[] = [SERVICE_FOR_GENDER.Both];

    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      const userInfo = await UserInformation.findOne({
        where: { app_user_id: tokenRes.id },
      });

      if (userInfo && userInfo.dataValues) {
        if (userInfo.dataValues.dob) {
          const dobParts = userInfo.dataValues.dob.split('/').map(Number);
          userAge = calculateAge(
            new Date(dobParts[2], dobParts[1] - 1, dobParts[0]),
            AGE_RESULT_TYPE.Years
          );
        }

        const genderId = userInfo.dataValues.gender_id;
        if (genderId && genderId !== SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Both]) {
          userGenderConditions = [
            SERVICE_FOR_GENDER.Both,
            genderId === SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Male]
              ? SERVICE_FOR_GENDER.Male
              : SERVICE_FOR_GENDER.Female,
          ];
        }
      }
    }

    const serviceCategories = await ServiceCategory.findAll({
      attributes: ['id', 'category_title'],
      where: {
        deleted: '0',
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: '1' } : {}),
        ...(SCI ? { id: SCI } : {}),
      },
      include: {
        required: true,
        model: Service,
        as: 'service',
        attributes: ['id', 'service_title', 'service_cost'],
        include: [
          {
            required: false,
            model: AppMedia,
            attributes: ['media_url', 'media_type'],
            where: {
              entity_type: EntityType.Services,
              deleted: '0',
            },
          },
        ],
        where: {
          deleted: '0',
          is_active: '1',
          is_published: '1',
          publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
          ...(tokenRes.role_id === STATIC_ROLE.Customer
            ? {
                service_age_min_criteria: {
                  [Op.or]: {
                    [Op.lte]: userAge,
                    [Op.is]: null,
                  },
                },
                service_age_max_criteria: {
                  [Op.or]: {
                    [Op.gte]: userAge,
                    [Op.is]: null,
                  },
                },
                service_for_gender: {
                  [Op.or]: {
                    [Op.in]: userGenderConditions,
                    [Op.is]: null,
                  },
                },
              }
            : {}),
        },
      },
    });

    return resSuccess({
      data: serviceCategories,
    });
  } catch (e) {
    throw e;
  }
};

export const getAllRelatedService = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const service_id = req.params.id;

    const findService = await Service.findOne({
      where: {
        id: service_id,
        deleted: '0',
        is_active: '1',
      },
    });

    if (!findService) {
      return resNotFound({ message: notFoundMessage('Service') });
    }

    let userGenderConditions: string[] = [SERVICE_FOR_GENDER.Both];
    let userAge: number | null = null;

    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      const userInfo = await UserInformation.findOne({
        where: { app_user_id: tokenRes.id },
      });

      if (userInfo && userInfo.dataValues) {
        if (userInfo.dataValues.dob) {
          const dobParts = userInfo.dataValues.dob.split('/').map(Number);
          userAge = calculateAge(
            new Date(dobParts[2], dobParts[1] - 1, dobParts[0]),
            AGE_RESULT_TYPE.Years
          );
        }

        const genderId = userInfo.dataValues.gender_id;
        if (genderId && genderId !== SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Both]) {
          userGenderConditions = [
            SERVICE_FOR_GENDER.Both,
            genderId === SERVICE_FOR_GENDER_ID[SERVICE_FOR_GENDER.Male]
              ? SERVICE_FOR_GENDER.Male
              : SERVICE_FOR_GENDER.Female,
          ];
        }
      }
    }

    const whereCondition: WhereOptions = [
      {
        service_category_id: findService.dataValues.service_category_id,
        deleted: '0',
        is_active: '1',
        is_published: '1',
        publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
        id: { [Op.ne]: service_id },
      },
    ];

    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      whereCondition.push(
        {
          service_age_min_criteria: {
            [Op.or]: [{ [Op.lte]: userAge }, { [Op.is]: null }],
          },
        },
        {
          service_age_max_criteria: {
            [Op.or]: [{ [Op.gte]: userAge }, { [Op.is]: null }],
          },
        },
        {
          service_for_gender: {
            [Op.or]: [{ [Op.in]: userGenderConditions }, { [Op.is]: null }],
          },
        }
      );
    }

    const findAllRelatedService = await Service.findAll({
      include: [
        {
          required: false,
          model: AppMedia,
          attributes: ['media_url', 'media_type'],
          where: {
            entity_type: EntityType.Services,
            deleted: '0',
          },
        },
      ],
      where: whereCondition,
    });

    return resSuccess({ data: findAllRelatedService });
  } catch (error) {
    throw error;
  }
};
