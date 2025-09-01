import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  resUnknownError,
} from '../utils/shared-functions';
import { Op } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  NOT_FOUND,
  ID_IS_REQUIRED,
  LIBRARY_DIRECTORY_CONTENT_CREATE_SUCCESS,
  LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
} from '../utils/app-messages';
import LibraryContent from '../model/library-content.model';
import LibraryContentFiles from '../model/library-content-files.model';

export const createLibraryContentFiles = async (req: Request) => {
  try {
    const { library_content_id, file_type, file_path } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    var findLibraryContentFilesId = await LibraryContent.findOne({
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
    if (!findLibraryContentFilesId) {
      return resUnknownError({
        data: library_content_id,
        message: NOT_FOUND,
      });
    }

    const addNewLibraryContentFilesPayload = {
      library_content_id: library_content_id,
      file_type: file_type,
      file_path: file_path,
      created_by: tokenRes.id,
      created_date: getLocalDate(),
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };
    const createLibraryContentFiles = await LibraryContentFiles.create(
      addNewLibraryContentFilesPayload
    );

    return resSuccess({
      message: LIBRARY_DIRECTORY_CONTENT_CREATE_SUCCESS,
      data: createLibraryContentFiles,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllLibraryContentFiles = async (re: any) => {
  try {
    const findLibraryContentFiles = await LibraryContentFiles.findAll({});
    return resSuccess({
      data: findLibraryContentFiles,
    });
  } catch (error) {
    throw error;
  }
};

export const getLibraryContentFilesById = async (req: any) => {
  try {
    const libaryContentFilesId = req.params.id;
    const findLibraryContentFiles = await LibraryContentFiles.findOne({
      where: {
        id: {
          [Op.eq]: libaryContentFilesId,
        },
      },
    });
    if (!findLibraryContentFiles) {
      return resNotFound({ message: NOT_FOUND });
    }
    return resSuccess({
      data: findLibraryContentFiles,
    });
  } catch (error) {
    throw error;
  }
};
export const getLibraryContentByLibraryContentId = async (req: any) => {
  try {
    const libaryContentId = req.params.library_content_id;
    const findLibraryContentFiles = await LibraryContentFiles.findOne({
      where: {
        library_content_id: {
          [Op.eq]: libaryContentId,
        },
      },
    });
    if (!findLibraryContentFiles) {
      return resNotFound({ message: NOT_FOUND });
    }
    return resSuccess({
      data: findLibraryContentFiles,
    });
  } catch (error) {
    throw error;
  }
};

export const updateLibraryContentFiles = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const libConFilesId = req.params.id;
    const { library_content_id, file_type, file_path } = req.body;

    if (!libConFilesId) {
      return resError({
        message: ID_IS_REQUIRED,
      });
    }
    const existingLibConFiles = await LibraryContentFiles.findByPk(libConFilesId);
    if (existingLibConFiles?.dataValues?.library_content_id != library_content_id) {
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

    if (!existingLibConFiles) {
      return resError({
        message: NOT_FOUND,
      });
    }
    let updateLibConFilesPayload = {
      library_content_id: library_content_id || existingLibConFiles?.dataValues?.library_content_id,
      file_type: file_type || existingLibConFiles?.dataValues?.file_type,
      file_path: file_path || existingLibConFiles?.dataValues?.file_path,
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
    };
    const updateLibConFiles = await LibraryContentFiles.update(updateLibConFilesPayload, {
      where: {
        id: libConFilesId,
      },
    });

    return resSuccess({
      message: LIBRARY_DIRECTORY_CONTENT_UPDATED_SUCCESSFULLY,
      data: updateLibConFiles,
    });
  } catch (error) {
    throw error;
  }
};
