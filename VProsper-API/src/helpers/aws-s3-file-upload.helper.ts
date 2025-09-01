import * as AWS from 'aws-sdk';
import {
  AWS_S3_ACCESS_KEY,
  AWS_S3_BUCKET_NAME,
  AWS_S3_REGION,
  AWS_S3_SECRET_KEY,
  AWS_S3_URL_EXPIRY_TIME,
} from '../config/env.var';
import sharp from 'sharp';
import { ENTITY_TYPE_LABEL_FOR_MEDIA } from '../utils/app-enumeration';
import { generateImagePaths, resNotFound } from '../utils/shared-functions';
import { notFoundMessage } from '../utils/app-messages';

// Configure the AWS SDK with your AWS S3 credentials
AWS.config.update({
  region: AWS_S3_REGION,
  accessKeyId: AWS_S3_ACCESS_KEY,
  secretAccessKey: AWS_S3_SECRET_KEY,
});

const s3 = new AWS.S3();
const THUMBNAIL_WIDTH_GENERAL = 350;
const THUMBNAIL_WIDTH_COMMUNITY = 550;

export const supportedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/tiff',
  'image/jpg',
];

export const uploadFileToAwsS3 = async (
  key: string,
  fileContent: Buffer,
  mimeType: string,
  isPublic: boolean = false,
  thumbFilePath: string | null
): Promise<void> => {
  const params: AWS.S3.PutObjectRequest = {
    Bucket: AWS_S3_BUCKET_NAME,
    Key: key,
    Body: fileContent,
    ContentType: mimeType,
    Tagging: `public=${isPublic}`,
  };

  if (thumbFilePath && supportedImageTypes.includes(mimeType)) {
    const thumbnailFileBuffer = await sharp(fileContent).resize(THUMBNAIL_WIDTH_GENERAL).toBuffer();
    await s3
      .putObject({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: thumbFilePath,
        Body: thumbnailFileBuffer,
        ContentType: mimeType,
        Tagging: `public=${isPublic}`,
      })
      .promise();
  }

  return new Promise((resolve, reject) => {
    s3.upload(params, (err: Error, data: AWS.S3.ManagedUpload.SendData) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

const removeTempSegment = (path: string): string => {
  const pathParts = path.split('/');
  const tempIndex = pathParts.indexOf('temp');
  if (tempIndex !== -1) {
    pathParts.splice(tempIndex, 1);
  }
  return pathParts.join('/');
};

const removeThumb = (url: string): string => {
  // Use a regular expression to replace 'thumb-' in the filename
  return url.replace(/\/thumb-([^/]+)$/, '/$1');
};

export const moveFilesToAwsEntityTypeDirectory = async (
  entityType: string,
  entityRecordId: number,
  filePath: string,
  isPublic: boolean = true
): Promise<string> => {
  // Construct new file path
  const trimUrl = removeTempSegment(filePath);
  const newFilePath = `${entityType}/${entityRecordId}/${trimUrl}`;

  // Ensure CopySource is properly formatted
  const copySource = encodeURIComponent(`${AWS_S3_BUCKET_NAME}/${filePath}`);

  try {
    // Copy the file to the new location
    await s3
      .copyObject({
        Bucket: AWS_S3_BUCKET_NAME,
        CopySource: copySource,
        Key: newFilePath,
        Tagging: `public=${isPublic}`,
      })
      .promise();

    // Delete the original file
    await s3
      .deleteObject({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: filePath,
      })
      .promise();

    // Download the file to a temporary location
    const originalFile = await s3
      .getObject({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: newFilePath,
      })
      .promise();

    if (!originalFile.Body) {
      throw resNotFound({ message: notFoundMessage('File') });
    }

    const mimeType = originalFile.ContentType || '';

    // Check if the file is an image
    if (supportedImageTypes.includes(mimeType)) {
      // Extract file name from the path
      const fileName = trimUrl.split('/').pop() || trimUrl;
      const thumbnailPath = `${entityType}/${entityRecordId}/thumb-${fileName}`;

      // Create local paths for the temporary files
      const localTempFilePath = `/tmp/${fileName}`;
      const localTempThumbnailPath = `/tmp/thumb-${fileName}`;
      const fs = require('fs');
      // Write the original file to a temporary location
      fs.writeFileSync(localTempFilePath, originalFile.Body);

      // Use sharp to create a thumbnail and save it locally
      await sharp(localTempFilePath)
        .resize(
          entityType === ENTITY_TYPE_LABEL_FOR_MEDIA.Blogs
            ? THUMBNAIL_WIDTH_COMMUNITY
            : THUMBNAIL_WIDTH_GENERAL
        )
        .toFile(localTempThumbnailPath);

      // Read the thumbnail file and upload it to S3
      const thumbnailFileBuffer = fs.readFileSync(localTempThumbnailPath);
      await s3
        .putObject({
          Bucket: AWS_S3_BUCKET_NAME,
          Key: thumbnailPath,
          Body: thumbnailFileBuffer,
          ContentType: mimeType, // Using the original image's MIME type
          Tagging: `public=${isPublic}`,
        })
        .promise();

      // Clean up local temporary files
      fs.unlinkSync(localTempFilePath);
      fs.unlinkSync(localTempThumbnailPath);

      // Return thumbnail path for image files
      return thumbnailPath;
    }

    // Return the updated file path for non-image files
    return newFilePath;
  } catch (error: any) {
    throw error;
  }
};

export const generatePresignedUrlAwsS3 = async (filePath: string): Promise<string> => {
  const params = {
    Bucket: AWS_S3_BUCKET_NAME,
    Key: filePath,
    Expires: AWS_S3_URL_EXPIRY_TIME, // URL expiry time in seconds
  };

  return s3.getSignedUrlPromise('getObject', params);
};

export const removeImageFromS3 = async (filePath: string): Promise<void> => {
  const paths = generateImagePaths(filePath);

  try {
    await s3
      .deleteObject({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: paths.original,
      })
      .promise();

    await s3
      .deleteObject({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: paths.thumbnail,
      })
      .promise();
  } catch (error: any) {
    throw error;
  }
};

export const updateFilesTaggingOnS3 = async (
  filePath: string,
  isPublic: boolean
): Promise<void> => {
  try {
    const originalUrl = removeThumb(filePath);

    await s3
      .putObjectTagging({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: filePath,
        Tagging: {
          TagSet: [{ Key: 'public', Value: isPublic.toString() }],
        },
      })
      .promise();

    await s3
      .putObjectTagging({
        Bucket: AWS_S3_BUCKET_NAME,
        Key: originalUrl,
        Tagging: {
          TagSet: [{ Key: 'public', Value: isPublic.toString() }],
        },
      })
      .promise();
  } catch (error: any) {
    throw error;
  }
};
