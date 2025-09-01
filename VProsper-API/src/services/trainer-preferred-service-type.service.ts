import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failDeleteMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import TrainerPreferredServiecType from '../model/trainer-preferred-service-type.model';
import TrainerInformation from '../model/trainer-information.model';
import { Op, Sequelize } from 'sequelize';
import ServiceCategory from '../model/service-category.model';
import dbContext from '../config/dbContext';

export const createTrainerPreferredServiceType = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { serviceCategoryIds } = req.body;

    const existingTrainer = await TrainerInformation.findOne({
      where: {
        app_user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!existingTrainer) {
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    const existingServiceCategory = await ServiceCategory.findAll({
      where: {
        id: { [Op.in]: serviceCategoryIds },
        deleted: '0',
        is_active: '1',
      },
    });

    if (serviceCategoryIds.length !== existingServiceCategory.length) {
      return resNotFound({ message: notFoundMessage('Service Category') });
    }

    const existingTrainerPreferredServiceType = await TrainerPreferredServiecType.findAll({
      where: {
        trainer_id: existingTrainer.dataValues.id,
        service_category_id: { [Op.in]: serviceCategoryIds },
        user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (existingTrainerPreferredServiceType.length > 0) {
      return resError({
        message: duplicateMessage('Service TrainerPreferred Service Type'),
      });
    }

    const existingSCIds = (
      await TrainerPreferredServiecType.findAll({
        where: {
          trainer_id: existingTrainer.dataValues.id,
          user_id: tokenRes.id,
          service_category_id: { [Op.in]: serviceCategoryIds },
        },
        attributes: ['service_category_id'],
      })
    ).map((rowItem) => rowItem.dataValues.service_category_id);

    const notExistedSCIds: number[] = serviceCategoryIds.filter(
      (scId: number) => !existingSCIds.includes(scId)
    );

    const trn = await dbContext.transaction();
    try {
      await TrainerPreferredServiecType.update(
        {
          deleted: '0',
          modified_date: getLocalDate(),
          modified_by: tokenRes.id,
        },
        {
          where: {
            trainer_id: existingTrainer.dataValues.id,
            service_category_id: { [Op.in]: existingSCIds },
            user_id: tokenRes.id,
          },
          transaction: trn,
        }
      );

      await TrainerPreferredServiecType.bulkCreate(
        notExistedSCIds.map((scId) => ({
          trainer_id: existingTrainer.dataValues.id,
          user_id: tokenRes.id,
          service_category_id: scId,
          is_active: '1',
          deleted: '0',
          created_by: tokenRes.id,
          created_date: getLocalDate(),
        })),
        {
          transaction: trn,
        }
      );

      await trn.commit();
      return resSuccess({ message: createMessage('Trainer Preferred Service Type') });
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (error) {
    throw error;
  }
};

export const getAllTrainerPreferredServiecType = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findTrainerPreferredServiecType = await TrainerPreferredServiecType.findAll({
      include: {
        model: ServiceCategory,
        as: 'SC',
        attributes: [],
      },
      attributes: [
        'id',
        'service_category_id',
        [Sequelize.literal('"SC"."category_title"'), 'category_title'],
      ],
      where: { user_id: tokenRes.id, deleted: '0' },
    });

    return resSuccess({
      data: findTrainerPreferredServiecType,
    });
  } catch (error) {
    throw error;
  }
};

export const deleteTrainerPreferredServiceType = async (req: Request) => {
  try {
    const TrainerServiceTypeId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!TrainerServiceTypeId) {
      return resError({
        message: RequireMessage('Trainer Preferred Service Type Id'),
      });
    }

    const existingTrainerPreferredService = await TrainerPreferredServiecType.findOne({
      where: {
        id: TrainerServiceTypeId,
        user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!existingTrainerPreferredService) {
      return resError({
        message: notFoundMessage('Trainer Preferred Service Type'),
      });
    }

    const update = await TrainerPreferredServiecType.update(
      {
        deleted: '1',
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: TrainerServiceTypeId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message: deleteMessage('Trainer Preferred Service Type'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Trainer Preferred Service Type'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const getAllTrainerRemainingSkills = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const remainingSkills = await ServiceCategory.findAll({
      include: {
        required: false,
        model: TrainerPreferredServiecType,
        as: 'TPST',
        attributes: [],
        where: { user_id: tokenRes.id, deleted: '0' },
      },
      where: [
        Sequelize.where(Sequelize.col('"TPST"."id"'), Op.eq, null),
        { deleted: '0', is_active: '1' },
      ],
      attributes: ['id', 'category_title'],
    });

    return resSuccess({
      data: remainingSkills,
    });
  } catch (error) {
    throw error;
  }
};
