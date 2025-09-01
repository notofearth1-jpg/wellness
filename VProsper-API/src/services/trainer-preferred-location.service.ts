import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import {
  RequireMessage,
  createMessage,
  deleteMessage,
  failDeleteMessage,
  notFoundMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import TrainerPreferredLocations from '../model/trainer-preferred-locations.model';
import TrainerInformation from '../model/trainer-information.model';
import City from '../model/cite.model';
import { Op, Sequelize } from 'sequelize';
import dbContext from '../config/dbContext';

export const createTrainerPreferredLocations = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { location_ids, dl } = req.body;

    const trainer = await TrainerInformation.findOne({
      where: {
        app_user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!trainer) {
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    const existingCites = await City.findAll({
      where: {
        id: { [Op.in]: location_ids },
      },
    });

    if (location_ids.length !== existingCites.length) {
      return resNotFound({ message: notFoundMessage('Location') });
    }

    const existingTrainerLocationIds = (
      await TrainerPreferredLocations.findAll({
        where: {
          trainer_id: trainer.dataValues.id,
          user_id: tokenRes.id,
          location_id: { [Op.in]: location_ids },
        },
        attributes: ['location_id'],
      })
    ).map((rowItem) => rowItem.dataValues.location_id);

    const notExistedLocations: number[] = location_ids.filter(
      (locationId: number) => !existingTrainerLocationIds.includes(locationId)
    );

    const trn = await dbContext.transaction();
    try {
      await TrainerPreferredLocations.update(
        {
          deleted: '0',
          modified_date: getLocalDate(),
          modified_by: tokenRes.id,
        },
        {
          where: {
            trainer_id: trainer.dataValues.id,
            location_id: { [Op.in]: existingTrainerLocationIds },
            user_id: tokenRes.id,
          },
          transaction: trn,
        }
      );

      await TrainerPreferredLocations.bulkCreate(
        notExistedLocations.map((locationId) => ({
          trainer_id: trainer.dataValues.id,
          user_id: tokenRes.id,
          location_id: locationId,
          is_active: '1',
          deleted: '0',
          created_by: tokenRes.id,
          created_date: getLocalDate(),
        })),
        {
          transaction: trn,
        }
      );

      if (dl) {
        await TrainerPreferredLocations.update(
          {
            is_default: '0',
            modified_date: getLocalDate(),
            modified_by: tokenRes.id,
          },
          {
            where: {
              is_default: '1',
              trainer_id: trainer.dataValues.id,
              user_id: tokenRes.id,
            },
            transaction: trn,
          }
        );

        await TrainerPreferredLocations.update(
          {
            is_default: '1',
            modified_date: getLocalDate(),
            modified_by: tokenRes.id,
          },
          {
            where: {
              location_id: dl,
              trainer_id: trainer.dataValues.id,
              user_id: tokenRes.id,
            },
            transaction: trn,
          }
        );
      }
      await trn.commit();
      return resSuccess({ message: createMessage('Trainer Preferred Locations') });
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (error) {
    throw error;
  }
};

export const getAllTrainerPreferredLocations = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const trainerPreferredLocations = await TrainerPreferredLocations.findAll({
      include: {
        model: City,
        as: 'CT',
        attributes: [],
      },
      attributes: [
        'id',
        'location_id',
        [Sequelize.literal('"CT"."city_name"'), 'location_name'],
        'is_default',
      ],
      where: { user_id: tokenRes.id, deleted: '0' },
    });

    return resSuccess({
      data: trainerPreferredLocations,
    });
  } catch (error) {
    throw error;
  }
};

export const getTrainerDefaultLocation = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const trainerDefaultLocation = await TrainerPreferredLocations.findOne({
      include: {
        model: City,
        as: 'CT',
        attributes: [],
      },
      attributes: [
        'id',
        'location_id',
        [Sequelize.literal('"CT"."city_name"'), 'location_name'],
        'is_default',
      ],
      where: { user_id: tokenRes.id, deleted: '0', is_default: '1' },
    });

    if (!trainerDefaultLocation) {
      return resNotFound({ message: notFoundMessage('Default location') });
    }

    return resSuccess({
      data: trainerDefaultLocation,
    });
  } catch (error) {
    throw error;
  }
};

export const deletePreferredLocations = async (req: Request) => {
  try {
    const TrainerLocationId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!TrainerLocationId) {
      return resError({
        message: RequireMessage('Trainer Preferred Locations Id'),
      });
    }

    const existingPreferredLocations = await TrainerPreferredLocations.findOne({
      where: {
        id: TrainerLocationId,
        user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!existingPreferredLocations) {
      return resError({
        message: notFoundMessage('Trainer Preferred Locations'),
      });
    }

    const update = await TrainerPreferredLocations.update(
      {
        deleted: '1',
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: TrainerLocationId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message: deleteMessage('Trainer Preferred Locations'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Trainer Preferred Locations'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const getAllTrainerRemainingLocation = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const remainingLocations = await City.findAll({
      include: {
        required: false,
        model: TrainerPreferredLocations,
        as: 'TPL',
        attributes: [],
        where: { user_id: tokenRes.id, deleted: '0' },
      },
      where: Sequelize.where(Sequelize.col('"TPL"."id"'), Op.eq, null),
      attributes: ['id', 'city_name'],
    });

    return resSuccess({
      data: remainingLocations,
    });
  } catch (error) {
    throw error;
  }
};
