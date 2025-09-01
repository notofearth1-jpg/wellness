import { Request } from 'express';
import {
  parseInteger,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  resUnknownError,
  getPaymentSummary,
  prepareMessageFromParams,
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
  LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
  LIBRARY_DIRECTORY_CREATE_SUCCESS,
  NOT_FOUND,
  PARENT_DRAFT_MESSAGE,
  PARENT_INACTIVE_MESSAGE,
  RESTORE_MESSAGE,
  UNPROCESSABLE_ENTITY_CODE,
  activeInactiveMessage,
  deleteMessage,
  failDeleteMessage,
  itemHasExistsSubscription,
  notFoundMessage,
  restoredMessage,
} from '../utils/app-messages';
import LibraryDirectories, { IDirectoryChildren } from '../model/library-directories.model';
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
import dbContext from '../config/dbContext';
import { HAS_SUBSCRIPTION_ERROR_NAME } from '../utils/app-constants';
import LibraryContent from '../model/library-content.model';
import { libStatusValidation } from './library-content.service';

const existSameDirName = async (
  parentDirId: number,
  excludeDirId: number | null,
  title: string
) => {
  const sameTitleDirectory = await LibraryDirectories.findOne({
    where: [
      { parent_directory_id: parentDirId, directory_name: { [Op.iLike]: title }, deleted: '0' },
      excludeDirId ? { id: { [Op.ne]: excludeDirId } } : {},
    ],
  });

  return sameTitleDirectory && sameTitleDirectory.dataValues ? true : false;
};

export const createLibraryDirectory = async (req: Request) => {
  try {
    const {
      directory_name,
      description,
      duration,
      is_premium,
      parent_directory_id,
      course_price,
      course_discounted_price,
      status,
      is_public,
      is_course_specific,
      cover_image_path,
    } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const findParentDirectory = await LibraryDirectories.findOne({
      where: {
        id: {
          [Op.eq]: parent_directory_id,
        },
      },
    });
    if (!findParentDirectory) {
      return resNotFound({ message: NOT_FOUND });
    }

    let rootDirectoryId = null;
    if (parent_directory_id === 1) {
      rootDirectoryId = 1;
    } else {
      const resRootId: { p_id: number }[] = await dbContext.query(
        `select * from get_root_directory_id(${parent_directory_id})`,
        {
          type: QueryTypes.SELECT,
        }
      );
      rootDirectoryId = resRootId.length > 0 ? resRootId[0].p_id : null;
    }

    if (!rootDirectoryId) {
      return resNotFound({ message: notFoundMessage('Root directory') });
    }

    const resExistsSameDirName = await existSameDirName(parent_directory_id, null, directory_name);
    if (resExistsSameDirName) {
      return resError({ message: DUPLICATE_TITLE });
    }

    const statusValidation = await libStatusValidation(parent_directory_id, status);
    if (statusValidation.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return statusValidation;
    }
    const isActive = statusValidation.data.is_active;

    const LibraryDirectoryPayload = {
      directory_name: directory_name,
      description: description,
      duration: duration ? duration : null,
      is_premium: is_premium,
      parent_directory_id: parent_directory_id,
      course_price: parseInteger(course_price),
      course_discounted_price: parseInteger(course_discounted_price),
      status: status,
      is_public: is_public,
      is_active: isActive,
      is_course_specific: is_course_specific,
      cover_image_path: cover_image_path,
      deleted: '0',
      created_by: tokenRes.id,
      created_date: getLocalDate(),
      root_directory_id: rootDirectoryId,
    };
    const createLibraryDirectory = await LibraryDirectories.create(LibraryDirectoryPayload);

    if (cover_image_path) {
      const newCoverUrl = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.LibraryDirectory,
        createLibraryDirectory.dataValues.id,
        cover_image_path,
        is_premium === '0' ? true : false
      );

      await LibraryDirectories.update(
        {
          cover_image_path: newCoverUrl,
          modified_date: getLocalDate(),
          modified_by: tokenRes.id,
        },
        {
          where: {
            id: createLibraryDirectory.dataValues.id,
          },
        }
      );
    }

    return resSuccess({
      message: LIBRARY_DIRECTORY_CREATE_SUCCESS,
      data: createLibraryDirectory,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllLibraryDirectories = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findLibraryDirectories = await LibraryDirectories.findAll({
      where: {
        deleted: {
          [Op.eq]: '0',
        },
        is_active: {
          [Op.eq]: '1',
        },
        id: {
          [Op.gt]: '1',
        },
      },
      attributes: [
        'id',
        'directory_name',
        'description',
        'duration',
        'parent_directory_id',
        'is_premium',
        'course_price',
        'course_discounted_price',
        'status',
        'is_public',
        'is_course_specific',
        'cover_image_path',
        'is_active',
        'deleted',
        'is_active',
        // [
        //   Sequelize.literal(
        //     `(SELECT * FROM check_library_subscription(${tokenRes.id},${ENTITY_TYPE.LibraryDirectory},library_directories.id))`
        //   ),
        //   'has_subscribed',
        // ],
      ],
    });
    return resSuccess({
      data: findLibraryDirectories,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryDirectoryById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const LibraryDirectoryId = req.params.id;
    const { sp } = req.query;
    const transactionChargePercentage = await getPaymentChargePercentage();

    const finLibraryDirectory = await LibraryDirectories.findOne({
      attributes: [
        'id',
        'directory_name',
        'description',
        'duration',
        'parent_directory_id',
        'is_premium',
        'course_price',
        'course_discounted_price',
        'status',
        'is_public',
        'is_active',
        'deleted',
        'created_by',
        'created_date',
        'modified_by',
        'modified_date',
        'is_course_specific',
        'cover_image_path',
        'root_directory_id',
        [
          Sequelize.literal(
            `(SELECT CASE WHEN COUNT(1) > 0 THEN 1 ELSE 0 END FROM public.favorites f where f.is_fav = '1' and entity_type = 2 and is_directory = '1' and entity_id = ${LibraryDirectoryId} and user_id = ${tokenRes.id})::bit`
          ),
          'is_fav',
        ],
        [
          Sequelize.literal(
            `(SELECT * FROM check_library_subscription(${tokenRes.id},${ENTITY_TYPE.LibraryDirectory},${LibraryDirectoryId}))`
          ),
          'has_subscribed',
        ],
        [
          Sequelize.literal(
            `(SELECT ${
              transactionChargePercentage && transactionChargePercentage > 0
                ? `COALESCE(course_discounted_price, course_price) * ${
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
        { id: LibraryDirectoryId },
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

    if (!finLibraryDirectory) {
      return resNotFound({ message: NOT_FOUND });
    }
    return resSuccess({
      data: finLibraryDirectory,
    });
  } catch (error) {
    throw error;
  }
};

export const activeLibraryDirectory = async (req: any) => {
  const trn = await dbContext.transaction();

  try {
    const findLibraryDirectory = await LibraryDirectories.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findLibraryDirectory) {
      await trn.rollback();
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active, subscription_consent } = req.body;

    if (is_active === '1') {
      const parentDirectory = await LibraryDirectories.findOne({
        where: { id: findLibraryDirectory.dataValues.parent_directory_id, deleted: '0' },
      });

      if (!(parentDirectory && parentDirectory.dataValues)) {
        await trn.rollback();
        return resNotFound({ message: notFoundMessage('Parent directory') });
      }

      if (parentDirectory.dataValues.is_active !== '1') {
        await trn.rollback();
        return resError({ message: PARENT_INACTIVE_MESSAGE });
      }
    }

    if (is_active === '0' && subscription_consent !== '1') {
      const subscriptions = await dbContext.query(
        `select * FROM get_included_purchased_subscriptions(${
          findLibraryDirectory.dataValues.root_directory_id === 1
            ? findLibraryDirectory.dataValues.id
            : findLibraryDirectory.dataValues.root_directory_id
        }, null)`,
        {
          type: QueryTypes.SELECT,
        }
      );

      if (subscriptions.length > 0) {
        await trn.rollback();
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: itemHasExistsSubscription('inactivation'),
          data: HAS_SUBSCRIPTION_ERROR_NAME,
        });
      }
    }

    const directoryChildrens: IDirectoryChildren[] = await dbContext.query(
      `select * FROM get_directory_with_children(${req.params.id} ,'0')`,
      {
        type: QueryTypes.SELECT,
      }
    );

    if (directoryChildrens && directoryChildrens.length > 0) {
      const directories = directoryChildrens.filter((item) => item.is_directory === '1');
      const contents = directoryChildrens.filter((item) => item.is_directory === '0');

      if (directories.length > 0) {
        await LibraryDirectories.update(
          { is_active: is_active },
          {
            where: {
              id: {
                [Op.in]: directories.map((item) => item.p_id),
              },
            },
            transaction: trn,
          }
        );
      }

      if (contents.length > 0) {
        await LibraryContent.update(
          { is_active: is_active },
          {
            where: {
              id: {
                [Op.in]: contents.map((item) => item.p_id),
              },
            },
            transaction: trn,
          }
        );
      }
    }

    await trn.commit();

    return resSuccess({
      message: activeInactiveMessage('Library Directory', req.body.is_active === '1'),
    });
  } catch (error) {
    await trn.rollback();
    throw error;
  }
};

export const deleteLibraryDirectory = async (req: any) => {
  const trn = await dbContext.transaction();

  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { subscription_consent } = req.query;

    const findLibraryDirectory = await LibraryDirectories.findOne({
      where: {
        id: req.params.id,
      },
      transaction: trn,
    });

    if (!findLibraryDirectory) {
      await trn.rollback();
      return resNotFound({ message: NOT_FOUND });
    }

    if (findLibraryDirectory.dataValues.deleted === '1') {
      const parentDirectory = await LibraryDirectories.findOne({
        where: { id: findLibraryDirectory.dataValues.parent_directory_id },
      });

      if (!(parentDirectory && parentDirectory.dataValues)) {
        return resNotFound({ message: notFoundMessage('Parent directory') });
      }

      if (parentDirectory.dataValues.deleted === '1') {
        return resError({ message: CAN_NOT_CHANGE_AS_PARENT_DELETE_MESSAGE });
      }
    }

    if (findLibraryDirectory.deleted === '0' && subscription_consent !== '1') {
      const subscriptions = await dbContext.query(
        `select * FROM get_included_purchased_subscriptions(${
          findLibraryDirectory.dataValues.root_directory_id === 1
            ? findLibraryDirectory.dataValues.id
            : findLibraryDirectory.dataValues.root_directory_id
        }, null)`,
        {
          type: QueryTypes.SELECT,
        }
      );

      if (subscriptions.length > 0) {
        await trn.rollback();

        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: itemHasExistsSubscription('deletion'),
          data: HAS_SUBSCRIPTION_ERROR_NAME,
        });
      }
    }

    if (findLibraryDirectory.dataValues.deleted === '1') {
      const resExistsSameDirName = await existSameDirName(
        findLibraryDirectory.dataValues.parent_directory_id,
        findLibraryDirectory.dataValues.id,
        findLibraryDirectory.dataValues.directory_name
      );
      if (resExistsSameDirName) {
        await trn.rollback();
        return resError({ message: DUPLICATE_TITLE });
      }
    }

    const directoryChildrens: IDirectoryChildren[] = await dbContext.query(
      `select * FROM get_directory_with_children(${req.params.id} ,${
        findLibraryDirectory.deleted == '1' ? "'1'" : "'0'"
      })`,
      {
        type: QueryTypes.SELECT,
      }
    );

    if (directoryChildrens && directoryChildrens.length > 0) {
      const duplicateDirectoryNames = Array.from(
        new Set(
          directoryChildrens.filter((item) => item.has_duplicate === '1').map((item) => item.name)
        )
      );

      if (duplicateDirectoryNames.length > 0 && subscription_consent !== '1') {
        await trn.rollback();
        const duplicateDirectoryNamesStr = duplicateDirectoryNames.join(', ');
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: prepareMessageFromParams(RESTORE_MESSAGE, [
            ['names', duplicateDirectoryNamesStr],
          ]),
          data: HAS_SUBSCRIPTION_ERROR_NAME,
        });
      }

      const directoriesIdToUpdate = directoryChildrens
        .filter(
          (item) =>
            item.is_directory === '1' &&
            (findLibraryDirectory.dataValues.deleted === '1' ? item.can_restore === '1' : true)
        )
        .map((item) => item.p_id);

      const contentIdToUpdate = directoryChildrens
        .filter(
          (item) =>
            item.is_directory === '0' &&
            (findLibraryDirectory.dataValues.deleted === '1' ? item.can_restore === '1' : true)
        )
        .map((item) => item.p_id);

      if (directoriesIdToUpdate.length > 0) {
        await LibraryDirectories.update(
          {
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
            deleted: findLibraryDirectory.deleted === '1' ? '0' : '1',
          },
          {
            where: {
              id: {
                [Op.in]: directoriesIdToUpdate,
              },
            },
            transaction: trn,
          }
        );
      }

      if (contentIdToUpdate.length > 0) {
        await LibraryContent.update(
          {
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
            deleted: findLibraryDirectory.deleted === '1' ? '0' : '1',
          },
          {
            where: {
              id: {
                [Op.in]: contentIdToUpdate,
              },
            },
            transaction: trn,
          }
        );
      }

      await trn.commit();
    }
  } catch (error) {
    await trn.rollback();
    throw error;
  }
};

export const updateLibraryDirectory = async (req: Request) => {
  const trn = await dbContext.transaction();

  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const LibraryDirectoryId = req.params.id;
    const {
      directory_name,
      description,
      duration,
      is_premium,
      parent_directory_id,
      course_price,
      course_discounted_price,
      status,
      is_public,
      is_active,
      is_course_specific,
      cover_image_path,
    } = req.body;

    if (!LibraryDirectoryId) {
      await trn.rollback();
      return resError({
        message: ID_IS_REQUIRED,
      });
    }

    const existingLibraryDirectory = await LibraryDirectories.findOne({
      where: { id: LibraryDirectoryId, deleted: '0' },
      transaction: trn,
    });

    if (!existingLibraryDirectory) {
      await trn.rollback();

      return resError({
        message: NOT_FOUND,
      });
    }

    const resExistsSameDirName = await existSameDirName(
      existingLibraryDirectory.dataValues.parent_directory_id,
      existingLibraryDirectory.dataValues.id,
      directory_name
    );
    if (resExistsSameDirName) {
      await trn.rollback();
      return resError({ message: DUPLICATE_TITLE });
    }

    if (existingLibraryDirectory.dataValues.status === LIBRARY_STATUS.Discontinued) {
      await trn.rollback();
      return resError({
        message: CAN_NOT_MODIFY_STATUS,
      });
    }

    const parentDirectory = await LibraryDirectories.findOne({
      where: { id: existingLibraryDirectory.dataValues.parent_directory_id, deleted: '0' },
    });

    if (!(parentDirectory && parentDirectory.dataValues)) {
      await trn.rollback();
      return resNotFound({ message: notFoundMessage('Parent directory') });
    }

    if (parentDirectory.dataValues.is_active === '0' && is_active === '1') {
      await trn.rollback();
      return resError({ message: PARENT_INACTIVE_MESSAGE });
    }

    if (
      parentDirectory.dataValues.status === LIBRARY_STATUS.Draft &&
      status === LIBRARY_STATUS.Published
    ) {
      await trn.rollback();
      return resError({ message: PARENT_DRAFT_MESSAGE });
    }

    let updateLibraryDirectory = {
      directory_name: directory_name || existingLibraryDirectory?.dataValues?.directory_name,
      description: description || existingLibraryDirectory?.dataValues?.description,
      duration: duration ? duration : null,
      is_premium: is_premium || existingLibraryDirectory?.dataValues?.is_premium,
      parent_directory_id:
        parent_directory_id || existingLibraryDirectory?.dataValues?.parent_directory_id,
      course_price:
        parseInteger(course_price) ||
        parseInteger(existingLibraryDirectory?.dataValues?.course_price),
      course_discounted_price: parseInteger(course_discounted_price),
      status: status || existingLibraryDirectory?.dataValues?.status,
      is_public: is_public || existingLibraryDirectory?.dataValues?.is_public,
      is_active: is_active || existingLibraryDirectory?.dataValues?.is_active,
      is_course_specific:
        is_course_specific || existingLibraryDirectory?.dataValues?.is_course_specific,
      cover_image_path: cover_image_path,
      deleted: '0',
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };

    await LibraryDirectories.update(updateLibraryDirectory, {
      where: {
        id: LibraryDirectoryId,
      },
      transaction: trn,
    });

    // this is check for status is changed or not we might need to change this in future
    // status !== existingLibraryDirectory.dataValues.status ||
    // is_active !== existingLibraryDirectory.dataValues.is_active

    const directoryChildrens: IDirectoryChildren[] = await dbContext.query(
      `select * FROM get_directory_with_children(${req.params.id} ,'0')`,
      {
        type: QueryTypes.SELECT,
      }
    );

    if (directoryChildrens && directoryChildrens.length > 0) {
      const directoryIds = directoryChildrens
        .filter((item) => item.is_directory === '1' && item.status !== LIBRARY_STATUS.Discontinued)
        .map((item) => item.p_id);

      const contentIds = directoryChildrens
        .filter((item) => item.is_directory === '0' && item.status !== LIBRARY_STATUS.Discontinued)
        .map((item) => item.p_id);

      if (directoryIds.length > 0) {
        await LibraryDirectories.update(
          { status: status, is_active: is_active },
          {
            where: {
              id: {
                [Op.in]: directoryIds,
              },
            },
            transaction: trn,
          }
        );
      }

      if (contentIds.length > 0) {
        await LibraryContent.update(
          { status: status, is_active: is_active },
          {
            where: {
              id: {
                [Op.in]: contentIds,
              },
            },
            transaction: trn,
          }
        );
      }
    }

    await trn.commit();

    return resSuccess({
      message: LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
    });
  } catch (error) {
    await trn.rollback();
    throw error;
  }
};

export const libraryDirectoryPaymentSummary = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const resLibraryDirectory = await LibraryDirectories.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!resLibraryDirectory) {
      return resNotFound({ message: notFoundMessage('Library directory') });
    }

    if (resLibraryDirectory.dataValues.course_price) {
      const resPaymentSummary = await getPaymentSummary({
        cost: resLibraryDirectory.dataValues.course_price,
        discount_cost: resLibraryDirectory.dataValues.course_discounted_price,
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
