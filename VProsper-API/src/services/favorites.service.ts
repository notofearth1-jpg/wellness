import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, QueryTypes } from 'sequelize';
import {
  ADD_LIBRARY_FAVORITES,
  ADD_SERVICE_FAVORITES,
  INTERNAL_SERVER_ERROR,
  REMOVE_LIBRARY_FAVORITES,
  REMOVE_SERVICE_FAVORITES,
  createMessage,
  notFoundMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Favorites from '../model/favorites.model';
import Service from '../model/service.model';
import dbContext from '../config/dbContext';
import { STATIC_ROLE } from '../utils/app-enumeration';

export const createFavorites = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { entity_type, entity_id, is_directory, is_fav } = req.body;

    if (entity_type === 1) {
      const findfaqs = await Service.findOne({
        where: {
          id: {
            [Op.eq]: entity_id,
          },
          deleted: {
            [Op.eq]: '0',
          },
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
      });

      if (!findfaqs) {
        return resNotFound({ message: notFoundMessage('service') });
      }
    }

    const existingFavorites = await Favorites.findOne({
      where: {
        user_id: tokenRes.id,
        entity_type: entity_type,
        entity_id: entity_id,
        is_directory: is_directory ? is_directory : null,
      },
    });

    if (existingFavorites && existingFavorites.dataValues) {
      const update = await Favorites.update(
        {
          is_fav: is_fav,
        },
        {
          where: {
            id: existingFavorites.dataValues.id,
          },
        }
      );

      if (entity_type === 1) {
        return resSuccess({
          message: is_fav === '0' ? REMOVE_SERVICE_FAVORITES : ADD_SERVICE_FAVORITES,
          data: update,
        });
      } else {
        return resSuccess({
          message: is_fav === '0' ? REMOVE_LIBRARY_FAVORITES : ADD_LIBRARY_FAVORITES,
          data: update,
        });
      }
    }

    const createFaqs = await Favorites.create({
      user_id: tokenRes.id,
      entity_type: entity_type,
      entity_id: entity_id,
      is_fav: is_fav,
      is_directory: is_directory || null,
      favorite_marked_date: getLocalDate(),
    });

    return resSuccess({
      message: createMessage('Favorites'),
      data: createFaqs,
    });
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getFavoriteByUser = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var favoriteData = await dbContext.query(
      `select * FROM get_favorites_by_user(${tokenRes.id})`,
      { type: QueryTypes.SELECT }
    );
    return resSuccess({
      data: favoriteData,
    });
  } catch (error) {
    throw error;
  }
};
