import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import Faqs, { FaqsType } from '../model/faqs.model';
import {
  INTERNAL_SERVER_ERROR,
  RequireMessage,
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
import { jwtTokenRes } from '../helpers/jwt.helper';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { FAQS_TYPE, STATIC_ROLE } from '../utils/app-enumeration';

export const createFaqs = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { question, answer, reference_links, tags, faq_type, is_common_for_service } = req.body;

    const existingFaqs = await Faqs.findOne({
      where: {
        faq_type: faq_type,
        question: question,
        deleted: '0',
      },
    });

    if (existingFaqs) {
      return resError({
        message: duplicateMessage('Faqs'),
      });
    }

    const createFaqs = await Faqs.create({
      faq_type: faq_type || '',
      question: question || '',
      answer: answer || '',
      reference_links: reference_links || '',
      tags: tags || '',
      is_common_for_service: is_common_for_service || '',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    });

    return resSuccess({
      message: createMessage('faq'),
      data: createFaqs,
    });
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getAllFaqs = async (req: any, getOnlyGeneral: boolean = false) => {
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

    const totalItems = await (<any>Faqs.count(<any>{
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        tokenRes?.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: '1' } : {},
        query
          ? {
              [Op.or]: [
                { question: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
                { answer: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              ],
            }
          : {},
        getOnlyGeneral ? { faq_type: FAQS_TYPE.Application } : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findFaqs = await Faqs.findAll({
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
      attributes: [
        'id',
        'faq_type',
        'question',
        'is_common_for_service',
        'answer',
        'reference_links',
        'tags',
        'is_active',
        'deleted',
        'modified_by',
        'created_date',
        'modified_date',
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
        tokenRes?.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: '1' } : {},
        query
          ? {
              [Op.or]: [
                { question: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
                { answer: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              ],
            }
          : {},
        getOnlyGeneral ? { faq_type: FAQS_TYPE.Application } : {},
      ],
    });

    const FindFaqs = findFaqs.map((faq: any) => ({
      ...faq.toJSON(),
      faq_type: FaqsType[faq.faq_type], // Map enum value to its textual representation
    }));

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    return resSuccess({
      data: { pagination: data, item: FindFaqs },
    });
  } catch (e) {
    throw e;
  }
};

export const getFaqsById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const faqsId = req.params.id; // Assuming 'id' is the parameter in the request

    const findfaqs = await Faqs.findOne({
      where: {
        id: {
          [Op.eq]: faqsId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    // Convert faq_type to textual representation
    // const FindFaqs = {
    //   ...findfaqs?.toJSON(),
    //   faq_type: findfaqs?.faq_type !== undefined ? FaqsType[findfaqs.faq_type] : undefined,
    // };

    if (!findfaqs) {
      return resNotFound({ message: notFoundMessage('faqs') });
    }

    return resSuccess({
      data: findfaqs,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const updateFaqs = async (req: Request) => {
  try {
    const FaqsId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { question, answer, reference_links, tags, faq_type, is_common_for_service } = req.body;

    // Ensure FaqsId is provided in the request params
    if (!FaqsId) {
      return resError({
        message: RequireMessage('faq Id'),
      });
    }

    // Check if the service Faqs exists
    const existingFaqs = await Faqs.findByPk(FaqsId);

    if (!existingFaqs) {
      return resError({
        message: notFoundMessage('faq'),
      });
    }

    // Update the service Faqs
    const [update] = await Faqs.update(
      {
        faq_type: faq_type || existingFaqs.faq_type,
        question: question || existingFaqs.question,
        answer: answer || existingFaqs.answer,
        reference_links: reference_links || existingFaqs.reference_links,
        tags: tags || existingFaqs.tags,
        is_common_for_service: is_common_for_service || is_common_for_service,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: FaqsId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedFaqs = await Faqs.findByPk(FaqsId);
      return resSuccess({
        message: updateMessage('faq'),
        data: updatedFaqs,
      });
    } else {
      return resError({
        message: failUpdatedMessage('faq'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteFaqs = async (req: Request) => {
  try {
    const FaqsId = req.params.id;

    if (!FaqsId) {
      return resError({
        message: RequireMessage('faq Id'),
      });
    }

    const existingFaqs = await Faqs.findByPk(FaqsId);

    if (!existingFaqs) {
      return resError({
        message: notFoundMessage('faq'),
      });
    }

    const update = await Faqs.update(
      {
        deleted: existingFaqs.deleted === '1' ? '0' : '1',
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: FaqsId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message:
          existingFaqs.deleted === '1'
            ? restoredMessage(`Faq [${existingFaqs.dataValues.question}]`)
            : deleteMessage('Faq'),
      });
    } else {
      return resError({
        message: failDeleteMessage('faq'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeFaqs = async (req: Request) => {
  try {
    const faqsId = req.params.id;

    // Ensure faqsId is provided in the request params
    if (!faqsId) {
      return resError({
        message: RequireMessage('faqs Id'),
      });
    }

    // Check if the service faqs exists
    const existingfaqs = await Faqs.findByPk(faqsId);

    if (!existingfaqs) {
      return resError({
        message: notFoundMessage('faqs'),
      });
    }

    // Soft delete the service faqs by setting the deleted flag
    const update = await Faqs.update(
      {
        is_active: req.body.is_active,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: faqsId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message: activeInactiveMessage('Faq', req.body.is_active === '1'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failUpdatedMessage('faqs'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};
