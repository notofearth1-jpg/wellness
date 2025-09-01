import Highlights from '../model/highlights.model';
import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  FAILED_TO_UPDATE,
  HIGHLIGHTS_CREATE_SUCCESS,
  HIGHLIGHT_UPDATED_SUCCESSFULLY,
  ID_IS_REQUIRED,
  NOT_FOUND,
  activeInactiveMessage,
  deleteMessage,
  restoredMessage,
} from '../utils/app-messages';
import AppMedia, { EntityType } from '../model/app-media.model';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { ENTITY_TYPE_LABEL_FOR_MEDIA, STATIC_ROLE } from '../utils/app-enumeration';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';

export const createHighlights = async (req: Request) => {
  try {
    const { highlight_text, cancellation_charge_percentage, end_date, is_active, highlight_media } =
      req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const highLightPayload = {
      highlight_text: highlight_text,
      cancellation_charge_percentage: cancellation_charge_percentage,
      end_date: end_date,
      upload_datetime: getLocalDate(),
      user_id: tokenRes.id,
      is_active: is_active,
      deleted: '0',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    };
    const createHighlight = await Highlights.create(highLightPayload);

    const appMediaData = await Promise.all(
      highlight_media.map(async (media: any) => {
        const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
          ENTITY_TYPE_LABEL_FOR_MEDIA.Highlight,
          createHighlight.dataValues.id,
          media.media_url
        );

        return {
          entity_type: EntityType.Highlight,
          entity_record_id: createHighlight.dataValues.id,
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
      message: HIGHLIGHTS_CREATE_SUCCESS,
      data: { ...createHighlight.dataValues, createdAppMedia },
    });
  } catch (error) {
    throw error;
  }
};

export const getAllhighlights = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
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

    const totalItems = await (<any>Highlights.count(<any>{
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              highlight_text: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
        tokenRes.role_id === STATIC_ROLE.Customer
          ? { end_date: { [Op.gte]: getLocalDate().setHours(0, 0, 0) } }
          : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findhighlights = await Highlights.findAll({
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
        'highlight_text',
        'cancellation_charge_percentage',
        'end_date',
        'upload_datetime',
        'user_id',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        [
          Sequelize.literal(
            `COAlESCE((select 
                json_agg(json_build_object(
                  'media_type', media_type, 
                  'media_url', media_url, 
                  'media_title', media_title,
                  'entity_type', entity_type,
                  'entity_record_id', entity_record_id,
                  'media_description', media_description,
                  'is_active', is_active,
                  'deleted', deleted,
                  'created_date', created_date,
                  'modified_date', modified_date
                )) 
              from app_media 
              where 	
                entity_record_id="highlights"."id" 
                AND entity_type= ${EntityType.Highlight}
              ), '[]'::json)`
          ),
          'app_media',
        ],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              highlight_text: { [Op.iLike]: '%' + query + '%' },
            }
          : {},
        tokenRes.role_id === STATIC_ROLE.Customer
          ? { end_date: { [Op.gte]: getLocalDate().setHours(0, 0, 0) } }
          : {},
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    return resSuccess({
      data: { pagination: data, item: findhighlights },
    });
  } catch (error) {
    throw error;
  }
};

export const gethighlightsById = async (req: any) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  try {
    const highlightsId = req.params.id;
    const findhighlights = await Highlights.findOne({
      where: [
        {
          id: {
            [Op.eq]: highlightsId,
          },
        },
        {
          deleted: {
            [Op.eq]: '0',
          },
        },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
      ],
      include: [
        {
          model: AppMedia,
          where: {
            entity_type: EntityType.Highlight,
            entity_record_id: highlightsId,
            deleted: '0',
          },
          required: false,
        },
      ],
    });
    if (!findhighlights) {
      return resNotFound({ message: NOT_FOUND });
    }

    return resSuccess({
      data: findhighlights,
    });
  } catch (error) {
    throw error;
  }
};

export const activehighlights = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findhighlights = await Highlights.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findhighlights) {
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active } = req.body;
    const activehighlights = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const Acthighlights = await Highlights.update(activehighlights, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: Acthighlights,
      message: activeInactiveMessage('Highlight', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};

export const deletehighlights = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findhighlights = await Highlights.findByPk(req.params.id);

    if (!findhighlights) {
      return resNotFound({ message: NOT_FOUND });
    }

    // Update the Highlights record to mark it as deleted
    const delhighlights = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      deleted: findhighlights.deleted === '1' ? '0' : '1',
    };

    // Delete associated AppMedia records
    await AppMedia.update(delhighlights, {
      where: {
        entity_record_id: req.params.id,
        entity_type: EntityType.Highlight,
      },
    });

    await Highlights.update(delhighlights, {
      where: { id: req.params.id },
    });

    return resSuccess({
      message:
        findhighlights.deleted === '1'
          ? restoredMessage(`Highlight [${findhighlights.dataValues.highlight_text}]`)
          : deleteMessage('Highlight'),
    });
  } catch (error) {
    throw error;
  }
};

export const updateHighlights = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const highlightId = req.params.id;
    const {
      highlight_text,
      cancellation_charge_percentage,
      end_date,
      upload_datetime,
      is_active,
      highlight_media,
    } = req.body;

    if (!highlightId) {
      return resError({
        message: ID_IS_REQUIRED,
      });
    }

    const existingHighlight = await Highlights.findByPk(highlightId);
    if (!existingHighlight) {
      return resError({
        message: NOT_FOUND,
      });
    }

    // Update the highlight fields
    let updateHighLightsPayload = {
      highlight_text: highlight_text || existingHighlight.highlight_text,
      cancellation_charge_percentage:
        cancellation_charge_percentage || existingHighlight.cancellation_charge_percentage,
      end_date: end_date || existingHighlight.end_date,
      upload_datetime: upload_datetime || existingHighlight.upload_datetime,
      is_active: is_active || existingHighlight.is_active,
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };

    await existingHighlight.update(updateHighLightsPayload);

    // Update associated AppMedia records
    const appMediaData = highlight_media.map((media: any) => ({
      entity_type: EntityType.Highlight,
      entity_record_id: highlightId,
      media_type: media.media_type || '',
      media_url: media.media_url || '',
      media_title: media.media_title || '',
      media_description: media.media_description || '',
      created_date: getLocalDate(),
      modified_date: getLocalDate(),
    }));

    // Delete existing associated AppMedia records
    await AppMedia.destroy({
      where: {
        entity_record_id: highlightId,
        entity_type: EntityType.Highlight,
      },
    });

    // Create new associated AppMedia records
    const createdAppMedia = await AppMedia.bulkCreate(appMediaData);

    return resSuccess({
      message: HIGHLIGHT_UPDATED_SUCCESSFULLY,
      data: { ...existingHighlight.dataValues, createdAppMedia },
    });
  } catch (error) {
    throw error;
  }
};
