import { Op, QueryTypes } from 'sequelize';
import dbContext from '../config/dbContext';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { getLocalDate, resError, resSuccess } from '../utils/shared-functions';
import { createMessage, duplicateMessage, INTERNAL_SERVER_ERROR, RequireMessage } from '../utils/app-messages';
import ServiceRatings from '../model/service-rating.model';
import Service from '../model/service.model';
import { STATIC_ROLE } from '../utils/app-enumeration';

export const getServiceRatings = async (req: any) => {
  try {
    const serviceId = req.params.id;

    if (!serviceId) {
      return resError({
        message: RequireMessage('Service Id'),
      });
    }

    var bookings = await dbContext.query(`select * FROM get_service_ratings(${serviceId})`, {
      type: QueryTypes.SELECT,
    });
    return resSuccess({
      data: bookings,
    });
  } catch (error) {
    throw error;
  }
};

export const addServiceRating = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { service_id, ratings, comment, likes, not_likes, insights,booking_id } = req.body;

    const findReview = await ServiceRatings.findOne({
      where: {
        service_id: service_id,
        user_id:tokenRes.id,
        booking_id: booking_id
      }
    })

    if(findReview?.dataValues)
    {
        return resError({
          message: duplicateMessage('Feedback'),
        });
    }

    const ratingsObj = {
      review_date: getLocalDate(),
      service_id: service_id,
      ratings: ratings,
      comments: comment || null,
      insights: insights || null,
      likes: likes || null,
      not_likes: not_likes || null,
      user_id: tokenRes.id,
      booking_id:booking_id
    };

    const creatServiceRating = await ServiceRatings.create(ratingsObj);

    return resSuccess({
      message: createMessage('Service Ratings'),
      data: { ...creatServiceRating.dataValues },
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getFeedBackTags = async (req: any) => {
  try {
    const {service_id}= req.params;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (!service_id) {
      return resError({
        message: RequireMessage('Service Id'),
      });
    }
    const findService = await Service.findOne({
      attributes:[
        'service_tags',
        'feedback_tags',
        'id'
      ],
      where: {
        id: service_id,
        deleted: '0',
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    })
    return resSuccess({
      message: createMessage('Feedback tags'),
      data: { findService }
    });
  }
  catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};