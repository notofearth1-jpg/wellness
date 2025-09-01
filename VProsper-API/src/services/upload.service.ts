import multer from 'multer';
import { Request, Response } from 'express';
import {
  clientDecryptData,
  generateGUID,
  resBadRequest,
  resError,
  resSuccess,
} from '../utils/shared-functions';
import {
  DECRYPTION_FAIL,
  DEFAULT_STATUS_CODE_SUCCESS,
  INVALID_TYPE,
  RequireMessage,
  SUCCESSFULLY_UPLOAD,
  deleteMessage,
} from '../utils/app-messages';
import { ENTITY_TYPE_LABEL_FOR_MEDIA } from '../utils/app-enumeration';
import { EntityType } from '../model/app-media.model';
import {
  generatePresignedUrlAwsS3,
  removeImageFromS3,
  supportedImageTypes,
  uploadFileToAwsS3,
} from '../helpers/aws-s3-file-upload.helper';

export const generatePresignedUrlService = async (req: Request, res: Response) => {
  const encryptedFilePath = req.params.fp;

  if (!encryptedFilePath) {
    return resError({ message: RequireMessage('filePath') });
  }

  try {
    const decryptedFilePath = await clientDecryptData(
      encryptedFilePath,
      req.headers?.['x-cck']
    );

    if (decryptedFilePath.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return decryptedFilePath;
    }

    const url = await generatePresignedUrlAwsS3(decryptedFilePath.data); // for AWS S3

    return resSuccess({ data: url });
  } catch (error: any) {
    return error;
  }
};

const IMAGE_FILE_MIMETYPE = [
  'image/jpg',
  'image/jpeg',
  'image/png',
  'video/mp4',
  'audio/mpeg',
  'audio/m4a',
  'audio/x-m4a',
  'application/pdf',
];

const storage = multer.memoryStorage(); // Use memory storage to avoid saving to disk

var multerImageFile = multer({
  storage: storage,
  fileFilter: (req, file, callback) => {
    if (!IMAGE_FILE_MIMETYPE.includes(file.mimetype)) {
      return callback(new Error('Invalid mimetype!'));
    }
    return callback(null, true);
  },
  // limits: { fileSize: IMAGE_FILE_LIMIT },  may be need in future
}).single('myImageFile');

export const uploadImage = async (req: Request, res: Response) => {
  try {
    await new Promise((resolve) => {
      multerImageFile(req, res, async (err) => {
        if (err instanceof multer.MulterError) {
          // be need in future
          // if (err.code === MULTER_FILE_LIMIT_ERROR_CODE) {
          //   return res.status(400).json({ error: `Maximum file size is ${IMAGE_FILE_LIMIT}B.` });
          // }
          return res.status(500).json({ error: err.message });
        } else if (err) {
          return res.status(500).json({ error: err.message });
        }

        // Ensure req.file is defined
        if (!req.file) {
          return res.status(400).json({ error: RequireMessage('file') });
        }

        // Extract type and typeId from the request parameters
        const { type, typeId, isPremium } = req.body;

        // Determine the folder name based on the type
        let folderName: string;
        let isPublic: boolean = true;

        switch (parseInt(type)) {
          case EntityType.Highlight:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Highlight;
            break;
          case EntityType.Services:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Services;
            break;
          case EntityType.Identity:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Identity;
            isPublic = false;
            break;
          case EntityType.Post:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Post;
            break;
          case EntityType.Events:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Events;
            break;
          case EntityType.Blogs:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Blogs;
            break;
          case EntityType.Profile:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Profile;
            isPublic = false;
            break;
          case EntityType.Certificates:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Certificates;
            isPublic = false;
            break;
          case EntityType.Session:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Session;
            break;
          case EntityType.ServiceCategory:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.ServiceCategory;
            break;
          case EntityType.SystemHelp:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.SystemHelp;
            break;
          case EntityType.LibraryContent:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.LibraryContent;
            isPublic = isPremium == 'true' ? true : false;
            break;
          case EntityType.LibraryDirectory:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.LibraryDirectory;
            isPublic = isPremium == 'true' ? true : false;
            break;
          case EntityType.Notification:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Notification;
            break;
          case EntityType.Grievances:
            folderName = ENTITY_TYPE_LABEL_FOR_MEDIA.Grievances;
            isPublic = false;
            break;
          default:
            return resolve(resBadRequest({ message: INVALID_TYPE }));
        }

        // Construct the file path in the bucket
        let filePath: string;
        let thumbFilePath = null;
        const GUID = generateGUID();

        if (typeId) {
          filePath = `${folderName}/${Number(typeId)}/${GUID}-${req.file.originalname}`;
          if (supportedImageTypes.includes(req.file.mimetype)) {
            thumbFilePath = `${folderName}/${Number(typeId)}/thumb-${GUID}-${
              req.file.originalname
            }`;
          }
        } else {
          filePath = `temp/${GUID}-${req.file.originalname}`;
        }

        try {
          await uploadFileToAwsS3(
            filePath,
            req.file.buffer,
            req.file.mimetype,
            isPublic,
            thumbFilePath
          ); // this is for aws s3

          // Send success response
          return res.status(200).json({
            code: DEFAULT_STATUS_CODE_SUCCESS,
            message: SUCCESSFULLY_UPLOAD,
            data: { imagePath: thumbFilePath || filePath },
          });
        } catch (error: any) {
          return res.status(500).json({ error: error.message || error.toString() });
        }
      });
    });
  } catch (error: any) {
    // Handle unexpected errors
    return res.status(500).json({ error: error.message });
  }
};

export const removeImageService = async (req: Request, res: Response) => {
  const encryptedFilePath = req.params.fp;

  if (!encryptedFilePath) {
    return resError({ message: RequireMessage('filePath') });
  }

  if (!encryptedFilePath) {
    return resError({ message: RequireMessage('filePath') });
  }

  try {
    const decryptedFilePath = await clientDecryptData(
      encryptedFilePath,
      req.headers?.['x-cck']
    );

    if (decryptedFilePath.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return decryptedFilePath;
    }

    await removeImageFromS3(decryptedFilePath.data);

    return resSuccess({ message: deleteMessage('Image') });
  } catch (error: any) {
    throw error;
  }
};
