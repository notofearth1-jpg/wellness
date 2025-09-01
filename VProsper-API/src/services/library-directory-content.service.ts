import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  resUnknownError,
} from '../utils/shared-functions';
import { Op, QueryTypes } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  NOT_FOUND,
  ID_IS_REQUIRED,
  LIBRARY_DIRECTORY_CONTENT_CREATE_SUCCESS,
  LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
  notFoundMessage,
} from '../utils/app-messages';
import LibraryDirectoryContent from '../model/library_directory_contents.model';
import LibraryContent from '../model/library-content.model';
import LibraryDirectories from '../model/library-directories.model';
import dbContext from '../config/dbContext';

export const createLibraryDirectoryContent = async (req: Request) => {
  try {
    const { library_content_id, library_directory_id } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    var findLibraryDirectoryId = await LibraryDirectories.findOne({
      where: {
        id: { [Op.eq]: library_directory_id },
        deleted: {
          [Op.eq]: '0',
        },
      },
    });

    if (!findLibraryDirectoryId) {
      return resUnknownError({
        data: library_directory_id,
        message: NOT_FOUND,
      });
    }

    const checkDuplicateContentId = await LibraryDirectoryContent.findOne({
      where: {
        library_directory_id: { [Op.eq]: library_directory_id },
        library_content_id: { [Op.eq]: library_content_id },
      },
    });

    if (checkDuplicateContentId) {
      return resUnknownError({ message: 'Duplicate Content' });
    }

    let rootDirectoryId = null;
    if (library_directory_id === 1) {
      rootDirectoryId = 1;
    } else {
      const resRootId: { p_id: number }[] = await dbContext.query(
        `select * from get_root_directory_id(${library_directory_id})`,
        {
          type: QueryTypes.SELECT,
        }
      );
      rootDirectoryId = resRootId.length > 0 ? resRootId[0].p_id : null;
    }

    if (!rootDirectoryId) {
      return resNotFound({ message: notFoundMessage('Root directory') });
    }

    const trn = await dbContext.transaction();
    try {
      const createLibraryDirectoryContent = await LibraryDirectoryContent.create(
        {
          library_content_id: library_content_id,
          library_directory_id: library_directory_id,
          created_by: tokenRes.id,
          created_date: getLocalDate(),
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        { transaction: trn }
      );

      await LibraryContent.update(
        {
          root_directory_id: rootDirectoryId,
        },
        { where: { id: library_content_id }, transaction: trn }
      );

      await trn.commit();
      return resSuccess({
        message: LIBRARY_DIRECTORY_CONTENT_CREATE_SUCCESS,
        data: createLibraryDirectoryContent,
      });
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (error) {
    throw error;
  }
};

export const getAllLibraryDirectoryContent = async (re: any) => {
  try {
    const findLibraryDirectoryContent = await LibraryDirectoryContent.findAll({});
    return resSuccess({
      data: findLibraryDirectoryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryDirectoryContentById = async (req: any) => {
  try {
    const libaryDirectoryContentId = req.params.id;
    const findLibraryDirectoryContent = await LibraryDirectoryContent.findOne({
      where: {
        id: {
          [Op.eq]: libaryDirectoryContentId,
        },
      },
    });
    if (!findLibraryDirectoryContent) {
      return resNotFound({ message: NOT_FOUND });
    }
    return resSuccess({
      data: findLibraryDirectoryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryDirectoryContentByLibraryDirectoryId = async (req: any) => {
  try {
    const libaryDirectoryId = req.params.library_directory_id;
    const findLibraryDirectoryContent = await LibraryDirectoryContent.findOne({
      where: {
        library_directory_id: {
          [Op.eq]: libaryDirectoryId,
        },
      },
    });
    if (!findLibraryDirectoryContent) {
      return resNotFound({ message: NOT_FOUND });
    }
    return resSuccess({
      data: findLibraryDirectoryContent,
    });
  } catch (error) {
    throw error;
  }
};

export const updateLibraryDirectoryContent = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const libDirConId = req.params.id;
    const { library_content_id, library_directory_id } = req.body;

    if (!libDirConId) {
      return resError({
        message: ID_IS_REQUIRED,
      });
    }
    const existingLibDirCon = await LibraryDirectoryContent.findByPk(libDirConId);
    const checkDuplicateContentId = await LibraryDirectoryContent.findOne({
      where: {
        library_content_id: {
          [Op.notIn]: [library_directory_id, existingLibDirCon?.dataValues?.library_directory_id],
        },
      },
    });
    if (!checkDuplicateContentId) {
      return resUnknownError({ message: 'Duplicate Content' });
    }
    if (existingLibDirCon?.dataValues?.library_content_id != library_content_id) {
      var findLibraryContentId = await LibraryContent.findOne({
        where: {
          id: { [Op.eq]: library_content_id },
          deleted: {
            [Op.eq]: '0',
          },
          is_active: {
            [Op.eq]: '1',
          },
        },
      });
      if (!findLibraryContentId) {
        return resUnknownError({
          data: library_content_id,
          message: NOT_FOUND,
        });
      }
    }
    if (!existingLibDirCon?.dataValues?.library_directory_id != library_directory_id) {
      var findLibraryDirectoryId = await LibraryDirectories.findOne({
        where: {
          id: { [Op.eq]: library_directory_id },
          deleted: {
            [Op.eq]: '0',
          },
          is_active: {
            [Op.eq]: '1',
          },
        },
      });
      if (!findLibraryDirectoryId) {
        return resUnknownError({
          data: library_directory_id,
          message: NOT_FOUND,
        });
      }
    }
    if (!existingLibDirCon) {
      return resError({
        message: NOT_FOUND,
      });
    }
    let updateLibDirConPayload = {
      library_content_id: library_content_id || existingLibDirCon?.dataValues?.library_content_id,
      library_directory_id:
        library_directory_id || existingLibDirCon?.dataValues?.library_directory_id,
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };
    const updateLibDirCon = await LibraryDirectoryContent.update(updateLibDirConPayload, {
      where: {
        id: libDirConId,
      },
    });

    return resSuccess({
      message: LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
      data: updateLibDirCon,
    });
  } catch (error) {
    throw error;
  }
};
