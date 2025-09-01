import { Sequelize, WhereOptions } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import AppUser from '../model/app-user.model';
import TrainerFeedback from '../model/trainer-feedback.model';
import UserInformation from '../model/user-information.model';
import {
  createMessage,
  failUpdatedMessage,
  INTERNAL_SERVER_ERROR,
  RequireMessage,
  updateMessage,
} from '../utils/app-messages';
import { getLocalDate, resError, resSuccess } from '../utils/shared-functions';

export const addTrainerFeedback = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { trainer_id, comments, ratings, deleted } = req.body;
    const findFeedback = await TrainerFeedback.findOne({
      where: {
        trainer_id: trainer_id,
        user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!findFeedback) {
      const feedbackObj = {
        user_id: tokenRes.id,
        trainer_id: trainer_id,
        comments: comments || null,
        ratings: ratings || null,
        created_date: getLocalDate(),
      };
      const creatServiceRating = await TrainerFeedback.create(feedbackObj);

      return resSuccess({
        message: createMessage('Trainer Feedback'),
        data: { ...creatServiceRating.dataValues },
      });
    } else {
      const feedbackObj = {
        comments: comments || findFeedback.comments,
        deleted: deleted || findFeedback.deleted,
        ratings: ratings || findFeedback.ratings,
        modified_date: getLocalDate(),
      };

      const [updateFeedback] = await TrainerFeedback.update(feedbackObj, {
        where: {
          id: findFeedback.id,
        },
      });

      if (updateFeedback === 1) {
        const updatedFeedback = await TrainerFeedback.findByPk(findFeedback.id);
        return resSuccess({
          message: updateMessage('Trainer Feedback'),
          data: updatedFeedback,
        });
      } else {
        return resError({
          message: failUpdatedMessage('Trainer Feedback'),
        });
      }
    }
  } catch (err: any) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getAllTrainerFeedback = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    var { perPageRows, currentPage, orderBy, sortBy, trainer_id } = req.query;

    if (!trainer_id) {
      return resError({
        message: RequireMessage('Trainer ID'),
      });
    }

    const findFeedback = await TrainerFeedback.findOne({
      where: {
        trainer_id: trainer_id,
        user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const trainerFeedbackWhere: WhereOptions = [
      {
        deleted: '0',
        trainer_id: trainer_id,
      },
    ];

    const totalItems = await (<any>TrainerFeedback.count({
      where: trainerFeedbackWhere,
    }));

    const avgRatings = await TrainerFeedback.findAll({
      attributes: [[Sequelize.literal('ROUND(AVG(ratings), 1)'), 'avg_rating']],
      where: trainerFeedbackWhere,
    });

    data.totalItems = Number(totalItems);

    const findTrainerFeedbacks = await TrainerFeedback.findAll({
      include: [
        {
          model: AppUser,
          as: 'UI',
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
          as: 'TI',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'id',
        [Sequelize.literal(`"UI->user_information"."full_name"`), 'user_name'],
        'modified_date',
        [Sequelize.literal(`"TI->user_information"."full_name"`), 'trainer_name'],
        'comments',
        'ratings',
        'created_date',
        'user_id',
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: trainerFeedbackWhere,
    });
    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: {
        pagination: data,
        item: findTrainerFeedbacks,
        isFeedbackGiven: findFeedback ? false : true,
        totalRatings: totalItems,
        avgRatings: avgRatings[0].dataValues,
      },
    });
  } catch (e) {
    throw e;
  }
};
