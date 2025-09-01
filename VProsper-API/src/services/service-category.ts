import ServiceCategory from '../model/service-category.model';
import { Request } from 'express';
import {
  getDbFormattedDate,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, QueryTypes, Sequelize } from 'sequelize';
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
import dbContext from '../config/dbContext';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { ENTITY_TYPE_LABEL_FOR_MEDIA, STATIC_ROLE } from '../utils/app-enumeration';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';

export const createServiceCategory = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { category_title, category_options, category_desc, poster_image } = req.body;

    const existingCategory = await ServiceCategory.findOne({
      where: {
        category_title: category_title,
        deleted: '0',
      },
    });

    if (existingCategory) {
      return resError({
        message: duplicateMessage('Service Category'),
      });
    }

    const createServiceCategory = await ServiceCategory.create({
      category_title: category_title,
      category_options: category_options || [],
      category_desc: category_desc,
      poster_image: poster_image,
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    });

    if (poster_image) {
      const newPosterUrl = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.ServiceCategory,
        createServiceCategory.dataValues.id,
        poster_image
      );

      await ServiceCategory.update(
        {
          poster_image: newPosterUrl,
        },
        {
          where: {
            id: createServiceCategory.dataValues.id,
          },
        }
      );
    }

    return resSuccess({
      message: createMessage('Service Category'),
      data: createServiceCategory,
    });
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getAllServiceCategory = async (req: any) => {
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

    const totalItems = await (<any>ServiceCategory.count(<any>{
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
              category_title: {
                [Op.iLike]: '%' + sanitizeSearchText(query) + '%',
              },
            }
          : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findServiceCategory = await ServiceCategory.findAll({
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
        'category_title',
        'category_options',
        'category_desc',
        'poster_image',
        'is_active',
        'deleted',
        'created_by',
        'created_date',
        'modified_by',
        'modified_date',
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
        [
          Sequelize.literal(
            `(SELECT COUNT(1) FROM services WHERE service_category_id = "service_category"."id" and deleted='0' and is_active='1')`
          ),
          'total_services',
        ],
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
              category_title: {
                [Op.iLike]: '%' + sanitizeSearchText(query) + '%',
              },
            }
          : {},
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    return resSuccess({
      data: { pagination: data, item: findServiceCategory },
    });
  } catch (e) {
    throw e;
  }
};

const formattedDate = getDbFormattedDate() + 'T23:59:59';

export const getServiceCategoryById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const categoryId = req.params.id; // Assuming 'id' is the parameter in the request

    const findServiceCategory = await ServiceCategory.findOne({
      attributes: [
        'id',
        'category_title',
        'category_options',
        'category_desc',
        'poster_image',
        'is_active',
        'deleted',
        'created_by',
        'created_date',
        'modified_by',
        'modified_date',
        [
          Sequelize.literal(
            `(SELECT COUNT(1) FROM services WHERE service_category_id = "service_category"."id" AND deleted = '0' AND is_active = '1' AND is_published = '1' AND publish_date <= '${formattedDate}')`
          ),
          'total_services',
        ],
      ],
      where: {
        id: {
          [Op.eq]: categoryId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findServiceCategory) {
      return resNotFound({ message: notFoundMessage('Service Category') });
    }

    return resSuccess({
      data: findServiceCategory,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const updateServiceCategory = async (req: Request) => {
  try {
    const categoryId = req.params.id;
    const { category_title, category_options, category_desc, poster_image, is_active } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure categoryId is provided in the request params
    if (!categoryId) {
      return resError({
        message: RequireMessage('Service Category Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceCategory.findByPk(categoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Service Category'),
      });
    }

    // Update the service category
    const [update] = await ServiceCategory.update(
      {
        category_title: category_title || existingCategory.category_title,
        category_options: category_options || existingCategory.category_options,
        category_desc: category_desc || existingCategory.category_desc,
        poster_image: poster_image,
        is_active: is_active || existingCategory.is_active,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: categoryId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedCategory = await ServiceCategory.findByPk(categoryId);
      return resSuccess({
        message: updateMessage('Service Category'),
        data: updatedCategory,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Service Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteServiceCategory = async (req: Request) => {
  try {
    const categoryId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure categoryId is provided in the request params
    if (!categoryId) {
      return resError({
        message: RequireMessage('Service Category Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceCategory.findByPk(categoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Service Category'),
      });
    }

    // Soft delete the service category by setting the deleted flag
    const update = await ServiceCategory.update(
      {
        deleted: existingCategory.deleted === '1' ? '0' : '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: categoryId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message:
          existingCategory.deleted === '1'
            ? restoredMessage(`Service Category [${existingCategory.category_title}]`)
            : deleteMessage('Service Category'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('Service Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeServiceCategory = async (req: Request) => {
  try {
    const categoryId = req.params.id;

    // Ensure categoryId is provided in the request params
    if (!categoryId) {
      return resError({
        message: RequireMessage('Service Category Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceCategory.findByPk(categoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Service Category'),
      });
    }

    // Soft delete the service category by setting the deleted flag
    const update = await ServiceCategory.update(
      {
        is_active: req.body.is_active,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: categoryId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message: activeInactiveMessage('Offering Category', req.body.is_active === '1'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failUpdatedMessage('Offering Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getFaqsForService = async (req: any) => {
  try {
    var serviceId = req.params.id;
    var { uin } = req.query;

    if (uin && uin.toLowerCase() === 'faqs') {
      var serviceFaqs = await dbContext.query(`select * FROM get_faqs(${serviceId})`, {
        type: QueryTypes.SELECT,
      });
      return resSuccess({
        data: serviceFaqs,
      });
    } else {
      var serviceFaqs = await dbContext.query(`select * FROM get_service_faqs(${serviceId})`, {
        type: QueryTypes.SELECT,
      });
      return resSuccess({
        data: serviceFaqs,
      });
    }
  } catch (error) {
    throw error;
  }
};
