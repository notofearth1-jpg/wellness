import { Request } from 'express';
import {
  parseInteger,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  resUnknownError,
  getPaymentSummary,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, QueryTypes, Sequelize } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE,
  CAN_NOT_MODIFY_STATUS,
  DEFAULT_STATUS_CODE_SUCCESS,
  DUPLICATE_TITLE,
  FAILED_TO_UPDATE,
  HIGHLIGHTS_CREATE_SUCCESS,
  HIGHLIGHT_UPDATED_SUCCESSFULLY,
  ID_IS_REQUIRED,
  LIBRARY_CONTENT_CREATE_SUCCESS,
  LIBRARY_CONTENT_UPDATED_SUCCESSFULLY,
  NOT_CREATE_CHILD_IN_DISCONTINUED_DIRECTORY,
  NOT_CREATE_DISCONTINUED,
  NOT_FOUND,
  PARENT_CHILD_BOTH_HAS_TO_DRAFT,
  PARENT_DRAFT_MESSAGE,
  PARENT_INACTIVE_MESSAGE,
  UNPROCESSABLE_ENTITY_CODE,
  activeInactiveMessage,
  deleteMessage,
  failDeleteMessage,
  itemHasExistsSubscription,
  notFoundMessage,
  restoredMessage,
} from '../utils/app-messages';
import LibraryContent from '../model/library-content.model';
import dbContext from '../config/dbContext';
import {
  ENTITY_TYPE,
  ENTITY_TYPE_LABEL_FOR_MEDIA,
  LIBRARY_STATUS,
  STATIC_ROLE,
  SUBSCRIPTION_STATUS,
} from '../utils/app-enumeration';
import { getPaymentChargePercentage } from './system-configurations.service';
import {
  moveFilesToAwsEntityTypeDirectory,
  updateFilesTaggingOnS3,
} from '../helpers/aws-s3-file-upload.helper';
import { HAS_SUBSCRIPTION_ERROR_NAME } from '../utils/app-constants';
import LibraryDirectoryContent, {
  ILibraryDirectoryContentInstance,
} from '../model/library_directory_contents.model';
import LibraryDirectories from '../model/library-directories.model';

interface IParentDirectory extends ILibraryDirectoryContentInstance {
  dataValues: {
    is_active: '1' | '0';
    status: number;
    deleted: '1' | '0';
  } & ILibraryDirectoryContentInstance['dataValues'];
}

const hasContentWithSameTitle = async (
  dirId: number | null,
  contentId: number | null,
  excludeContentId: number | null,
  title: string
) => {
  if (!dirId && !contentId) {
    return false;
  }

  if (contentId) {
    const directoryContent = await LibraryDirectoryContent.findOne({
      attributes: ['id', 'library_directory_id'],
      where: {
        library_content_id: contentId,
      },
    });

    if (!(directoryContent && directoryContent.dataValues)) {
      return resNotFound({ message: 'Library directory content' });
    }

    dirId = directoryContent.dataValues.library_directory_id;
  }

  if (!dirId) {
    return false;
  }

  const sameTitleContent = await LibraryDirectoryContent.findOne({
    attributes: ['id'],
    where: [
      { library_directory_id: dirId },
      Sequelize.where(Sequelize.col('"library_content"."title"'), Op.iLike, title),
    ],
    include: {
      attributes: [],
      model: LibraryContent,
      as: 'library_content',
      where: [excludeContentId ? { id: { [Op.ne]: excludeContentId } } : {}, { deleted: '0' }],
    },
  });

  return sameTitleContent && sameTitleContent.dataValues ? true : false;
};

export const libStatusValidation = async (parentDirId: number, status: number) => {
  const parentDirectory = await LibraryDirectories.findOne({
    where: { id: parentDirId, deleted: '0' },
  });

  if (!(parentDirectory && parentDirectory.dataValues)) {
    return resNotFound({ message: notFoundMessage('Parent directory') });
  }

  if (parentDirectory.dataValues.status === LIBRARY_STATUS.Discontinued) {
    return resError({ message: NOT_CREATE_CHILD_IN_DISCONTINUED_DIRECTORY });
  }

  if (status === LIBRARY_STATUS.Discontinued) {
    return resError({ message: NOT_CREATE_DISCONTINUED });
  }

  if (
    parentDirectory.dataValues.status === LIBRARY_STATUS.Draft &&
    status !== LIBRARY_STATUS.Draft
  ) {
    return resError({ message: PARENT_CHILD_BOTH_HAS_TO_DRAFT });
  }

  return resSuccess({ data: parentDirectory.dataValues });
};

export const createLibraryContent = async (req: Request) => {
  try {
    const {
      title,
      is_premium,
      content_price,
      content_discounted_price,
      description,
      duration,
      content_tags,
      status,
      file_path,
      file_type,
      is_public,
      directory_id,
      is_course_specific,
    } = req.body;

    const tokenRes = jwtTokenRes(req.headers.authorization);

    const hasExistingTitle = await hasContentWithSameTitle(directory_id, null, null, title);
    if (hasExistingTitle) {
      return resError({ message: DUPLICATE_TITLE });
    }

    const statusValidation = await libStatusValidation(directory_id, status);
    if (statusValidation.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return statusValidation;
    }
    const isActive = statusValidation.data.is_active;

    const createLibraryContent = await LibraryContent.create({
      title: title,
      is_premium: is_premium,
      content_price: content_price,
      content_discounted_price: content_discounted_price,
      description: description,
      duration: duration ? duration : null,
      content_tags: content_tags,
      status: status,
      file_type: file_type,
      file_path: file_path,
      is_public: is_public,
      is_active: isActive,
      deleted: '0',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
      is_course_specific: is_course_specific,
    });

    if (file_path) {
      const newfilePath = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.LibraryContent,
        createLibraryContent.dataValues.id,
        file_path,
        is_premium === '0' ? true : false
      );

      await LibraryContent.update(
        {
          file_path: newfilePath,
        },
        {
          where: {
            id: createLibraryContent.dataValues.id,
          },
        }
      );
    }

    return resSuccess({
      message: LIBRARY_CONTENT_CREATE_SUCCESS,
      data: createLibraryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllLibraryContent = async (re: any) => {
  try {
    const { query, sd } = re.query;
    const tokenRes = jwtTokenRes(re.headers.authorization);

    const findLibraryContent = await LibraryContent.findAll({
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
      ],
      attributes: [
        'id',
        'title',
        'is_premium',
        'content_price',
        'content_discounted_price',
        'description',
        'duration',
        'content_tags',
        'status',
        'file_type',
        'is_active',
        'file_path',
        'deleted',
        // [
        //   Sequelize.literal(
        //     `(SELECT * FROM check_library_subscription(${tokenRes.id},${ENTITY_TYPE.LibraryContent},library_content.id))`
        //   ),
        //   'has_subscribed',
        // ],
      ],
    });
    return resSuccess({
      data: findLibraryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryContentById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const libraryContentId = req.params.id;
    const { sp } = req.query;
    const transactionChargePercentage = await getPaymentChargePercentage();

    const finLibraryContent = await LibraryContent.findOne({
      attributes: [
        'id',
        'title',
        'is_premium',
        'content_price',
        'content_discounted_price',
        'description',
        'duration',
        'content_tags',
        'status',
        'file_type',
        'file_path',
        'is_public',
        'is_active',
        'deleted',
        'created_by',
        'created_date',
        'modified_by',
        'modified_date',
        'is_course_specific',
        'root_directory_id',
        [
          Sequelize.literal(
            `(SELECT CASE WHEN COUNT(1) > 0 THEN 1 ELSE 0 END FROM public.favorites f where f.is_fav = '1' and entity_type = 2 and is_directory IS NULL and entity_id = ${libraryContentId} and user_id = ${tokenRes.id})::bit`
          ),
          'is_fav',
        ],
        [
          Sequelize.literal(
            `(SELECT * FROM check_library_subscription(${tokenRes.id},${ENTITY_TYPE.LibraryContent}, ${libraryContentId}))`
          ),
          'has_subscribed',
        ],
        [
          Sequelize.literal(
            `(SELECT ${
              transactionChargePercentage && transactionChargePercentage > 0
                ? `COALESCE(content_discounted_price, content_price) * ${
                    transactionChargePercentage / 100
                  }`
                : '0.00'
            })`
          ),
          'transaction_charge',
        ],
        [Sequelize.literal(`(SELECT 0.00)`), 'tax'],
      ],
      where: [
        { id: libraryContentId },
        !(sp && sp === 'true') ? { deleted: '0' } : {},
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin
            ? !(sp && sp === 'true')
              ? { is_active: { [Op.eq]: '1' } }
              : {}
            : {}),
        },
      ],
    });

    if (!finLibraryContent) {
      return resNotFound({ message: NOT_FOUND });
    }

    return resSuccess({
      data: finLibraryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const activeLibraryContent = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findLibraryContent = await LibraryContent.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findLibraryContent) {
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active, subscription_consent } = req.body;

    if (is_active === '1') {
      const parentDirectory = await (<Promise<IParentDirectory>>LibraryDirectoryContent.findOne({
        where: { library_content_id: findLibraryContent.dataValues.id },
        attributes: [
          [Sequelize.literal('library_directory.is_active'), 'is_active'],
          [Sequelize.literal('library_directory.status'), 'status'],
        ],
        include: {
          attributes: [],
          required: true,
          model: LibraryDirectories,
          as: 'library_directory',
        },
      }));

      if (!(parentDirectory && parentDirectory.dataValues)) {
        return resNotFound({ message: notFoundMessage('Parent directory') });
      }

      if (parentDirectory.dataValues.deleted === '1') {
        return resError({ message: CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE });
      }

      if (parentDirectory.dataValues.is_active !== '1') {
        return resError({ message: PARENT_INACTIVE_MESSAGE });
      }
    }

    if (is_active === '0' && subscription_consent !== '1') {
      const subscriptions = await dbContext.query(
        `select * FROM get_included_purchased_subscriptions(${
          findLibraryContent.dataValues.root_directory_id === 1
            ? 'null, ' + findLibraryContent.dataValues.id
            : findLibraryContent.dataValues.root_directory_id + ', null'
        })`,
        {
          type: QueryTypes.SELECT,
        }
      );

      if (subscriptions.length > 0) {
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: itemHasExistsSubscription('inactivation'),
          data: HAS_SUBSCRIPTION_ERROR_NAME,
        });
      }
    }

    const activeLibraryContent = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const ActLibraryContent = await LibraryContent.update(activeLibraryContent, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: ActLibraryContent,
      message: activeInactiveMessage('Library Content', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};

export const deleteLibraryContent = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { subscription_consent } = req.query;
    const findLibraryContent = await LibraryContent.findByPk(req.params.id);

    if (!findLibraryContent) {
      return resNotFound({ message: NOT_FOUND });
    }

    if (findLibraryContent.dataValues.deleted === '1') {
      const parentDirectory = await (<Promise<IParentDirectory>>LibraryDirectoryContent.findOne({
        where: { library_content_id: findLibraryContent.dataValues.id },
        attributes: [
          [Sequelize.literal('library_directory.is_active'), 'is_active'],
          [Sequelize.literal('library_directory.status'), 'status'],
          [Sequelize.literal('library_directory.deleted'), 'deleted'],
        ],
        include: {
          attributes: [],
          required: true,
          model: LibraryDirectories,
          as: 'library_directory',
        },
      }));

      if (!(parentDirectory && parentDirectory.dataValues)) {
        return resNotFound({ message: notFoundMessage('Parent directory') });
      }

      if (parentDirectory.dataValues.deleted === '1') {
        return resError({ message: CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE });
      }
    }

    if (findLibraryContent.deleted === '0' && subscription_consent !== '1') {
      const subscriptions = await dbContext.query(
        `select * FROM get_included_purchased_subscriptions(${
          findLibraryContent.dataValues.root_directory_id === 1
            ? 'null, ' + findLibraryContent.dataValues.id
            : findLibraryContent.dataValues.root_directory_id + ', null'
        })`,
        {
          type: QueryTypes.SELECT,
        }
      );

      if (subscriptions.length > 0) {
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: itemHasExistsSubscription('deletion'),
          data: HAS_SUBSCRIPTION_ERROR_NAME,
        });
      }
    }

    if (findLibraryContent.deleted === '1') {
      const hasExistingTitle = await hasContentWithSameTitle(
        null,
        findLibraryContent.dataValues.id,
        findLibraryContent.dataValues.id,
        findLibraryContent.dataValues.title
      );
      if (hasExistingTitle) {
        return resError({ message: DUPLICATE_TITLE });
      }
    }
    const delLibraryContent = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      deleted: findLibraryContent.deleted == '1' ? '0' : '1',
    };

    const DelLibraryContent = await LibraryContent.update(delLibraryContent, {
      where: { id: req.params.id },
    });

    if (DelLibraryContent && DelLibraryContent[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message:
          findLibraryContent.deleted === '1'
            ? restoredMessage(`File [${findLibraryContent.title}]`)
            : deleteMessage('File'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('File'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const updateLibraryContent = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const libraryContentId = req.params.id;
    const {
      title,
      is_premium,
      content_price,
      content_discounted_price,
      description,
      duration,
      content_tags,
      status,
      file_type,
      file_path,
      is_public,
      is_active,
    } = req.body;

    if (!libraryContentId) {
      return resError({
        message: ID_IS_REQUIRED,
      });
    }
    const existingLibraryContent = await LibraryContent.findOne({
      where: { id: libraryContentId, deleted: '0' },
    });
    if (!existingLibraryContent) {
      return resError({
        message: NOT_FOUND,
      });
    }

    const hasExistingTitle = await hasContentWithSameTitle(
      null,
      existingLibraryContent.dataValues.id,
      existingLibraryContent.dataValues.id,
      title
    );
    if (hasExistingTitle) {
      return resError({ message: DUPLICATE_TITLE });
    }

    if (existingLibraryContent.dataValues.status === LIBRARY_STATUS.Discontinued) {
      return resError({
        message: CAN_NOT_MODIFY_STATUS,
      });
    }

    const parentDirectory = await (<Promise<IParentDirectory>>LibraryDirectoryContent.findOne({
      where: { library_content_id: existingLibraryContent.dataValues.id },
      attributes: [
        [Sequelize.literal('library_directory.is_active'), 'is_active'],
        [Sequelize.literal('library_directory.status'), 'status'],
      ],
      include: {
        attributes: [],
        required: true,
        model: LibraryDirectories,
        as: 'library_directory',
      },
    }));

    if (!(parentDirectory && parentDirectory.dataValues)) {
      return resNotFound({ message: notFoundMessage('Parent directory') });
    }

    if (parentDirectory.dataValues.is_active === '0' && is_active === '1') {
      return resError({ message: PARENT_INACTIVE_MESSAGE });
    }

    if (parentDirectory.dataValues.deleted === '1') {
      return resError({ message: CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE });
    }

    if (
      parentDirectory.dataValues.status === LIBRARY_STATUS.Draft &&
      status === LIBRARY_STATUS.Published
    ) {
      return resError({ message: PARENT_DRAFT_MESSAGE });
    }

    let updateLibraryContent = {
      title: title || existingLibraryContent?.dataValues?.title,
      is_premium: is_premium || existingLibraryContent?.dataValues?.is_premium,
      content_price:
        parseInteger(content_price) ||
        parseInteger(existingLibraryContent?.dataValues?.content_price),
      content_discounted_price: parseInteger(content_discounted_price),
      description: description || existingLibraryContent?.dataValues?.description,
      duration: duration ? duration : null,
      content_tags: content_tags || [],
      status: status || existingLibraryContent?.dataValues?.status,
      file_type: file_type || existingLibraryContent?.dataValues?.file_type,
      file_path: file_path,
      is_public: is_public || existingLibraryContent?.dataValues?.is_public,
      is_active: is_active || existingLibraryContent?.dataValues?.is_active,
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };

    // Check if is_premium has changed
    const hasIsPremiumChanged =
      is_premium !== undefined && is_premium !== existingLibraryContent.dataValues.is_premium;

    // If is_premium has changed, update file visibility
    if (hasIsPremiumChanged && file_path) {
      const newVisibility = is_premium === '0'; // "0" -> true (public), "1" -> false (private)
      await updateFilesTaggingOnS3(file_path, newVisibility);
    }

    const [rowsAffected] = await LibraryContent.update(updateLibraryContent, {
      where: {
        id: {
          [Op.eq]: libraryContentId,
        },
      },
    });

    if (rowsAffected === 1) {
      const updatedLibraryContent = await LibraryContent.findByPk(libraryContentId);
      return resSuccess({
        message: LIBRARY_CONTENT_UPDATED_SUCCESSFULLY,
        data: updatedLibraryContent,
      });
    } else {
      return resError({
        message: FAILED_TO_UPDATE,
      });
    }
  } catch (error) {
    throw error;
  }
};

export const searchLibraryContent = async (req: any) => {
  try {
    const { q, type, all } = req.query;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let libContent;

    if (type) {
      libContent = await dbContext.query(
        `select * FROM get_library_content_for_section(${tokenRes.id}, '${type}', '${
          all && all === 'true' ? 1 : 0
        }')`,
        {
          type: QueryTypes.SELECT,
        }
      );
    } else {
      libContent = await dbContext.query(
        `select * FROM search_library_content('${sanitizeSearchText(q)}', ${tokenRes.id})`,
        {
          type: QueryTypes.SELECT,
        }
      );
    }
    return resSuccess({
      data: libContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryContentByDirectory = async (req: any) => {
  try {
    const { q, sd, cs } = req.query;
    const directoryId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const libContent = await dbContext.query(
      `select * FROM get_library_content_by_directory_id(${directoryId},${tokenRes.role_id},${
        tokenRes.id
      },
      ${sd && sd.toLowerCase() === 'true' ? "'1'" : "'0'"}
      ${q ? ',' + "'" + q + "'" : `, 'all'`}
      ${cs === 'true' ? `, '1'` : ''})`,
      { type: QueryTypes.SELECT }
    );
    return resSuccess({
      data: libContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibDirectoryHierarchy = async (req: any) => {
  try {
    const directoryId = req.params.id;

    const libDirectoryHierarchy = await dbContext.query(
      `select * FROM get_directory_hierarchy(${directoryId})`,
      { type: QueryTypes.SELECT }
    );

    return resSuccess({
      data: libDirectoryHierarchy,
    });
  } catch (e) {
    throw e;
  }
};

export const libraryContentPaymentSummary = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const resLibraryContent = await LibraryContent.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!resLibraryContent) {
      return resNotFound({ message: notFoundMessage('Library content') });
    }

    if (resLibraryContent.dataValues.content_price) {
      const resPaymentSummary = await getPaymentSummary({
        cost: resLibraryContent.dataValues.content_price,
        discount_cost: resLibraryContent.dataValues.content_discounted_price,
        user_id: tokenRes.id,
      });

      if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resPaymentSummary;
      }
      return resSuccess({ data: resPaymentSummary.data });
    }
    return resSuccess();
  } catch (error) {
    throw error;
  }
};
