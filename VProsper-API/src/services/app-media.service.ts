import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op } from 'sequelize';
import AppMedia from '../model/app-media.model';
import {
  INTERNAL_SERVER_ERROR,
  RequireMessage,
  createMessage,
  deleteMessage,
  failDeleteMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';

export const createAppMedia = async (req: Request) => {
  try {
    const { entity_type, media_type, entity_record_id, media_url, media_title, media_description } =
      req.body;

    const createAppMedia = await AppMedia.create({
      entity_type: entity_type || '',
      media_type: media_type || '',
      entity_record_id: entity_record_id || null,
      media_url: media_url || '',
      media_title: media_title || '',
      media_description: media_description || '',
      created_date: getLocalDate(),
      modified_date: getLocalDate(),
    });

    return resSuccess({
      message: createMessage('AppMedia'),
      data: createAppMedia,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllAppMedia = async (req: any) => {
  try {
    const findFaqs = await AppMedia.findAll({
      where: {
        deleted: {
          [Op.eq]: '0',
        },
        is_active: {
          [Op.eq]: '1',
        },
      },
    });
    return resSuccess({
      data: findFaqs,
    });
  } catch (e) {
    throw e;
  }
};

export const updateAppMedia = async (req: Request) => {
  try {
    const AppMediaId = req.params.id;
    const { entity_type, media_type, entity_record_id, media_url, media_title, media_description } =
      req.body;
    // Ensure AppMediaId is provided in the request params
    if (!AppMediaId) {
      return resError({
        message: RequireMessage('AppMedia Id'),
      });
    }

    // Check if the service Faqs exists
    const existingAppMedia = await AppMedia.findByPk(AppMediaId);

    if (!existingAppMedia) {
      return resError({
        message: notFoundMessage('AppMedia'),
      });
    }

    // Update the service Faqs
    const [update] = await AppMedia.update(
      {
        entity_type: entity_type || existingAppMedia.entity_type,
        media_type: media_type || existingAppMedia.media_type,
        entity_record_id: entity_record_id || existingAppMedia.entity_record_id,
        media_url: media_url || existingAppMedia.media_url,
        media_title: media_title || existingAppMedia.media_title,
        media_description: media_description || existingAppMedia.media_description,

        modified_date: getLocalDate(),
      },
      {
        where: {
          id: AppMediaId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedFaqs = await AppMedia.findByPk(AppMediaId);
      return resSuccess({
        message: updateMessage('AppMedia'),
        data: updatedFaqs,
      });
    } else {
      return resError({
        message: failUpdatedMessage('AppMedia'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteAppMedia = async (req: Request) => {
  try {
    const AppMediaId = req.params.id;

    if (!AppMediaId) {
      return resError({
        message: RequireMessage('AppMedia Id'),
      });
    }

    const existingAppMedia = await AppMedia.findByPk(AppMediaId);

    if (!existingAppMedia) {
      return resError({
        message: notFoundMessage('AppMedia'),
      });
    }

    const update = await AppMedia.update(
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
        message: deleteMessage('AppMedia'),
      });
    } else {
      return resError({
        message: failDeleteMessage('AppMedia'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};
