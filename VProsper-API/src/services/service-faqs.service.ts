import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  INTERNAL_SERVER_ERROR,
  MIN_MAX_VALIDATION,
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
import ServiceFaqs from '../model/service-faqs.model';

export const createServiceFaqs = async (req: Request) => {
  try {
    const { service_id, service_faqs } = req.body;

    const serviceFaqs = service_faqs.map((media: any) => ({
      service_id: service_id,
      question_id: media.question_id,
      created_date: getLocalDate(),
      modified_date: getLocalDate(),
    }));

    const createServiceFaqs = await ServiceFaqs.bulkCreate(serviceFaqs);

    return resSuccess({
      message: createMessage('Service Faqs'),
      data: createServiceFaqs,
    });
  } catch (error) {
    throw error;
  }
};

export const deleteServiceFaqs = async (req: Request) => {
  try {
    const serviceFaqid = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure serviceFaqid is provided in the request params
    if (!serviceFaqid) {
      return resError({
        message: RequireMessage('serviceFaq Id'),
      });
    }

    // Check if the service category exists
    const existingserviceFaq = await ServiceFaqs.findByPk(serviceFaqid);

    if (!existingserviceFaq) {
      return resError({
        message: notFoundMessage('serviceFaq'),
      });
    }

    // Soft delete the service category by setting the deleted flag
    const update = await ServiceFaqs.update(
      {
        deleted: '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: serviceFaqid,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message: deleteMessage('serviceFaq'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('serviceFaq'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};
