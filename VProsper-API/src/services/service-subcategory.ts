import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import ServiceSubcategory from '../model/service-subcategory.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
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
import ServiceCategory from '../model/service-category.model';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { STATIC_ROLE } from '../utils/app-enumeration';

export const createServiceSubcategory = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { sub_category_title, service_category_id } = req.body;

    const existingSubcategory = await ServiceSubcategory.findOne({
      where: {
        sub_category_title: sub_category_title,
        service_category_id: service_category_id,
        deleted: '0',
      },
    });

    if (existingSubcategory) {
      return resError({
        message: duplicateMessage('Service Subcategory'),
      });
    }

    const createServiceCategory = await ServiceSubcategory.create({
      sub_category_title: sub_category_title || '',
      service_category_id: service_category_id || '',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    });

    return resSuccess({
      message: createMessage('Service Subcategory'),
      data: createServiceCategory,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllServiceSubcategory = async (req: any) => {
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

    const totalItems = await (<any>ServiceSubcategory.count(<any>{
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
              sub_category_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findServiceCategory = await ServiceSubcategory.findAll({
      include: [
        {
          model: ServiceCategory,
          attributes: [],
        },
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
        'sub_category_title',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        [Sequelize.literal('"service_category"."category_title"'), 'category_title'],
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
              sub_category_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findServiceCategory },
    });
  } catch (e) {
    console.error(e);
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getServiceSubcategoryById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const categoryId = req.params.id; // Assuming 'id' is the parameter in the request

    const findServiceCategory = await ServiceSubcategory.findAll({
      where: {
        service_category_id: {
          [Op.eq]: categoryId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findServiceCategory) {
      return resNotFound({ message: notFoundMessage('Service Subcategory') });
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

export const getServiceSubCategoryById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const categoryId = req.params.id;

    const findServiceCategory = await ServiceSubcategory.findOne({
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
      return resNotFound({ message: notFoundMessage('Sub Category') });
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

export const updateServiceSubcategory = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const SubcategoryId = req.params.id;
    const { sub_category_title, service_category_id, is_active } = req.body;

    // Ensure SubcategoryId is provided in the request params
    if (!SubcategoryId) {
      return resError({
        message: RequireMessage('Service Subcategory Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceSubcategory.findByPk(SubcategoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Service Subcategory'),
      });
    }

    const existingSubcategory = await ServiceSubcategory.findOne({
      where: {
        sub_category_title: sub_category_title,
        service_category_id: service_category_id,
        id: { [Op.ne]: SubcategoryId },
        deleted: '0',
      },
    });

    if (existingSubcategory) {
      return resError({
        message: duplicateMessage('Service Subcategory'),
      });
    }

    // Update the service category
    const [update] = await ServiceSubcategory.update(
      {
        sub_category_title: sub_category_title || existingCategory.sub_category_title,
        service_category_id: service_category_id || existingCategory.service_category_id,
        is_active: is_active || existingCategory.is_active,

        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: SubcategoryId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedCategory = await ServiceSubcategory.findByPk(SubcategoryId);
      return resSuccess({
        message: updateMessage('Service Subategory'),
        data: updatedCategory,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Service Subategory'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteServiceSubcategory = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const SubcategoryId = req.params.id;

    // Ensure SubcategoryId is provided in the request params
    if (!SubcategoryId) {
      return resError({
        message: RequireMessage('Service SubcategoryId'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceSubcategory.findByPk(SubcategoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Service Subcategory'),
      });
    }

    // Soft delete the service category by setting the deleted flag
    const update = await ServiceSubcategory.update(
      {
        deleted: existingCategory.deleted === '1' ? '0' : '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: SubcategoryId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message:
          existingCategory.deleted === '1'
            ? restoredMessage(`Service Subcategory [${existingCategory.sub_category_title}]`)
            : deleteMessage('Service Subcategory'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('Service Subcategory'),
      });
    }
  } catch (error) {
    console.error('Error soft deleting service category:', error);
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeServiceSubCategory = async (req: Request) => {
  try {
    const categoryId = req.params.id;

    // Ensure categoryId is provided in the request params
    if (!categoryId) {
      return resError({
        message: RequireMessage('service subCategory Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await ServiceSubcategory.findByPk(categoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('service subCategory'),
      });
    }

    // Soft delete the service category by setting the deleted flag
    const update = await ServiceSubcategory.update(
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
        message: activeInactiveMessage('Offering Sub Category', req.body.is_active === '1'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failUpdatedMessage('service subCategory'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};
