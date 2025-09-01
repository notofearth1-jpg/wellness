import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  createMessage,
  deleteMessage,
  failDeleteMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import ServiceCourseContent from '../model/service-course-content.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { ENTITY_TYPE_LABEL_FOR_MEDIA, STATIC_ROLE } from '../utils/app-enumeration';
import SessionCourseCompletedTopics from '../model/session-course-completed-topics.model';
import Session from '../model/session.model';
import Service from '../model/service.model';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';

export const createServiceCourseContent = async (req: Request) => {
  try {
    const {
      content_title,
      content_desc,
      content_image_url,
      content_delivery_time,
      service_id,
      library_content,
      library_directory,
    } = req.body;

    const createAppMedia = await ServiceCourseContent.create({
      content_title: content_title || '',
      content_desc: content_desc || '',
      content_image_url: content_image_url || '',
      library_content: library_content || [],
      library_directory: library_directory || [],
      content_sequence: 1,
      content_delivery_time: content_delivery_time || '',
      service_id: service_id || null,
      created_date: getLocalDate(),
    });

    if (content_image_url) {
      const newCoverImageUrl = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.Services,
        service_id,
        content_image_url
      );

      await ServiceCourseContent.update(
        {
          content_image_url: newCoverImageUrl,
          modified_date: getLocalDate(),
        },
        {
          where: {
            id: createAppMedia.dataValues.id,
          },
        }
      );
    }

    return resSuccess({
      message: createMessage('Service Course Content'),
      data: createAppMedia,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllServiceCourseContent = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var { perPageRows, currentPage, is_active, orderBy, sortBy, query, sId, sessionId } = req.query;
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

    const totalItems = await (<any>ServiceCourseContent.count({
      where: [
        {
          deleted: {
            [Op.eq]: '0',
          },
        },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              content_title: { [Op.iLike]: '%' + query + '%' },
            }
          : {},
        ...(sId ? [{ service_id: sId }] : []), // Include service_id condition if sId is provided
      ],
    }));

    data.totalItems = Number(totalItems);

    const findServiceCourseContent = await ServiceCourseContent.findAll({
      ...(!sessionId ? { limit: perPageRows * 1, offset: (currentPage - 1) * perPageRows } : {}),
      include: sessionId
        ? {
            required: false,
            model: SessionCourseCompletedTopics,
            as: 'SCE',
            attributes: ['completion_date'],
            where: { session_id: sessionId },
          }
        : [],
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: [
        ...(sessionId
          ? [
              Sequelize.literal(`
            EXISTS (
              SELECT 1 
              FROM sessions 
              WHERE sessions.id = ${sessionId} 
              AND sessions.service_id = "service_course_content"."service_id"
            )
          `),
            ]
          : []),
        {
          deleted: {
            [Op.eq]: '0',
          },
        },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              content_title: { [Op.iLike]: '%' + query + '%' },
            }
          : {},
        ...(sId ? [{ service_id: sId }] : []),
      ],
      attributes: [
        'id',
        'content_title',
        'content_desc',
        'content_delivery_time',
        'content_image_url',
        'service_id',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        'content_sequence',
        [
          Sequelize.literal(`
          (SELECT jsonb_agg(
            jsonb_build_object('id', lc.id, 'title', lc.title)
          )
          FROM library_content lc
          WHERE lc.id IN (
            SELECT unnest(
              STRING_TO_ARRAY(
                REGEXP_REPLACE("service_course_content"."library_content"::text, '\\[|\\]', '', 'g'),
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
                REGEXP_REPLACE("service_course_content"."library_directory"::text, '\\[|\\]', '', 'g'),
                ','
              )::integer[]
            )
          ))
        `),
          'library_directory',
        ],
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    let serviceInfo;
    if (sessionId) {
      serviceInfo = await Session.findOne({
        attributes: [
          [Sequelize.literal('schedule_date'), 'session_start_date'],
          'session_start_time',
          [
            Sequelize.literal(
              `("sessions"."schedule_date" + 
                (CASE WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
                  WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
                  WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
                  WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
                end))::DATE`
            ),
            'session_end_date',
          ],
          [Sequelize.literal('"service"."service_title"'), 'service_title'],
        ],
        where: { id: sessionId },
        include: {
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
      });
    }
    return resSuccess({
      data: {
        pagination: data,
        item: findServiceCourseContent,
        service: serviceInfo,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const getServiceCourseContentById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const ServiceCourseContentId = req.params.id; // Assuming 'id' is the parameter in the request

    const findServiceCourseContent = await ServiceCourseContent.findOne({
      attributes: [
        'id',
        'content_title',
        'content_desc',
        'content_delivery_time',
        'content_image_url',
        'service_id',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        'content_sequence',
        'library_content',
        'library_directory',
        [
          Sequelize.literal(
            `(select * from get_course_content_library_items(${ServiceCourseContentId}))`
          ),
          'library_items',
        ],
      ],
      where: {
        id: {
          [Op.eq]: ServiceCourseContentId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findServiceCourseContent) {
      return resNotFound({ message: notFoundMessage('Service Course Content') });
    }

    return resSuccess({
      data: findServiceCourseContent,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const updateServiceCourseContent = async (req: Request) => {
  try {
    const AppMediaId = req.params.id;
    const {
      content_title,
      content_desc,
      content_image_url,
      content_delivery_time,
      service_id,
      library_content,
      library_directory,
    } = req.body;

    if (!AppMediaId) {
      return resError({
        message: RequireMessage('Service Course Content Id'),
      });
    }

    const existingServiceCourseContent = await ServiceCourseContent.findByPk(AppMediaId);

    if (!existingServiceCourseContent) {
      return resError({
        message: notFoundMessage('Service Course Content'),
      });
    }

    const [update] = await ServiceCourseContent.update(
      {
        content_title: content_title || existingServiceCourseContent.content_title,
        content_desc: content_desc || existingServiceCourseContent.content_desc,
        content_image_url: content_image_url || existingServiceCourseContent.content_image_url,
        library_directory: library_directory || existingServiceCourseContent.library_directory,
        library_content: library_content || existingServiceCourseContent.library_content,
        content_delivery_time:
          content_delivery_time || existingServiceCourseContent.content_delivery_time,
        service_id: service_id || existingServiceCourseContent.service_id,

        modified_date: getLocalDate(),
      },
      {
        where: {
          id: AppMediaId,
        },
      }
    );

    if (update === 1) {
      const updatedFaqs = await ServiceCourseContent.findByPk(AppMediaId);
      return resSuccess({
        message: updateMessage('Service Course Content'),
        data: updatedFaqs,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Service Course Content'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteServiceCourseContent = async (req: Request) => {
  try {
    const AppMediaId = req.params.id;

    if (!AppMediaId) {
      return resError({
        message: RequireMessage('Service Course Content Id'),
      });
    }

    const existingServiceCourseContent = await ServiceCourseContent.findByPk(AppMediaId);

    if (!existingServiceCourseContent) {
      return resError({
        message: notFoundMessage('Service Course Content'),
      });
    }

    const update = await ServiceCourseContent.update(
      {
        deleted: '1',
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: AppMediaId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message: deleteMessage('Service Course Content'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Service Course Content'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeServiceCourseContent = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findService = await ServiceCourseContent.findOne({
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
    const ActService = await ServiceCourseContent.update(activeService, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({ data: ActService });
  } catch (error) {
    throw error;
  }
};
