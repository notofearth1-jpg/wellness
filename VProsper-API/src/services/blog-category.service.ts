import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, QueryTypes, Sequelize } from 'sequelize';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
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
import BlogCategory from '../model/blogs-category.model';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { STATIC_ROLE } from '../utils/app-enumeration';

export const createBlogCategory = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { category_title, category_meta_title, parent_category_id, slug, is_active } = req.body;

    const existingCategory = await BlogCategory.findOne({
      where: {
        category_title: category_title,
        deleted: '0',
      },
    });

    if (existingCategory) {
      return resError({
        message: duplicateMessage('Blog Category'),
      });
    }

    const createBlogCategory = await BlogCategory.create({
      category_title: category_title || '',
      category_meta_title: category_meta_title,
      parent_category_id: parent_category_id,
      slug: slug || '',
      is_active: is_active,
      created_by: tokenRes.id,
      created_date: getLocalDate(),
    });

    return resSuccess({
      message: createMessage('Blog Category'),
      data: createBlogCategory,
    });
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getAllBlogCategory = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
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

    const totalItems = await (<any>BlogCategory.count(<any>{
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
              category_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findBlogCategory = await BlogCategory.findAll({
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
        'category_meta_title',
        'parent_category_id',
        'slug',
        'is_active',
        'deleted',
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
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              category_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findBlogCategory },
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getBlogCategoryById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const blogBlogCategoryId = req.params.id; // Assuming 'id' is the parameter in the request

    const findBlogCategory = await BlogCategory.findOne({
      attributes: [
        'id',
        'category_title',
        'category_meta_title',
        'parent_category_id',
        'slug',
        'is_active',
        'deleted',
        'created_by',
        'created_date',
        'modified_by',
        'modified_date',
      ],
      where: {
        id: {
          [Op.eq]: blogBlogCategoryId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findBlogCategory) {
      return resNotFound({ message: notFoundMessage('Blog Category') });
    }

    return resSuccess({
      data: findBlogCategory,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const updateBlogCategory = async (req: Request) => {
  try {
    const BlogCategoryId = req.params.id;
    const { category_title, category_meta_title, parent_category_id, slug, is_active } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure BlogCategoryId is provided in the request params
    if (!BlogCategoryId) {
      return resError({
        message: RequireMessage('Blog Category Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await BlogCategory.findByPk(BlogCategoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Blog Category'),
      });
    }

    // Update the service category
    const [update] = await BlogCategory.update(
      {
        category_title: category_title || existingCategory.category_title,
        category_meta_title: category_meta_title || existingCategory.category_meta_title,
        parent_category_id: parent_category_id || existingCategory.parent_category_id,
        slug: slug || existingCategory.slug,
        is_active: is_active || existingCategory.is_active,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: BlogCategoryId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedCategory = await BlogCategory.findByPk(BlogCategoryId);
      return resSuccess({
        message: updateMessage('Blog Category'),
        data: updatedCategory,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Blog Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteBlogCategory = async (req: Request) => {
  try {
    const BlogCategoryId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure BlogCategoryId is provided in the request params
    if (!BlogCategoryId) {
      return resError({
        message: RequireMessage('Blog Category Id'),
      });
    }

    // Check if the service category exists
    const existingCategory = await BlogCategory.findByPk(BlogCategoryId);

    if (!existingCategory) {
      return resError({
        message: notFoundMessage('Blog Category'),
      });
    }

    // Delete the service category
    const update = await BlogCategory.update(
      {
        deleted: existingCategory.deleted === '1' ? '0' : '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: BlogCategoryId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      const updatedCategory = await BlogCategory.findByPk(BlogCategoryId);
      return resSuccess({
        message:
          existingCategory.deleted === '1'
            ? restoredMessage(`Blog Category [${existingCategory.category_title}]`)
            : deleteMessage('Blog Category'),
        data: updatedCategory,
      });
    } else {
      return resError({
        message: failDeleteMessage('Blog Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeBlogCategory = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findService = await BlogCategory.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findService) {
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active } = req.body;
    const activeService = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const ActService = await BlogCategory.update(activeService, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: ActService,
      message: activeInactiveMessage('Blog Category', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};
