import sharp from 'sharp';
import {
  DIGITAL_OCEAN_ACCESS_KEY,
  DIGITAL_OCEAN_BUCKET_NAME,
  DIGITAL_OCEAN_CDN_SPACES,
  DIGITAL_OCEAN_SECRET_KEY,
  DIGITAL_OCEAN_SPACES,
  DIGITAL_OCEAN_URL_EXPIRY_TIME,
} from '../config/env.var';
import * as AWS from 'aws-sdk';
import { ENTITY_TYPE_LABEL_FOR_MEDIA } from '../utils/app-enumeration';
import { generateImagePaths, resNotFound } from '../utils/shared-functions';
import { notFoundMessage } from '../utils/app-messages';

// Configure the AWS SDK with your Digital Ocean Spaces credentials
const spacesEndpoint = new AWS.Endpoint(DIGITAL_OCEAN_SPACES);
const spacesCdnEndpoint = new AWS.Endpoint(DIGITAL_OCEAN_CDN_SPACES);

const s3 = new AWS.S3({
  endpoint: spacesEndpoint,
  accessKeyId: DIGITAL_OCEAN_ACCESS_KEY,
  secretAccessKey: DIGITAL_OCEAN_SECRET_KEY,
});

const s3Cdn = new AWS.S3({
  endpoint: spacesCdnEndpoint,
  accessKeyId: DIGITAL_OCEAN_ACCESS_KEY,
  secretAccessKey: DIGITAL_OCEAN_SECRET_KEY,
});

export const uploadFileToS3 = async (
  key: string,
  fileContent: Buffer,
  mimeType: string,
  isPublic: boolean = false
): Promise<void> => {
  const params: AWS.S3.PutObjectRequest = {
    Bucket: DIGITAL_OCEAN_BUCKET_NAME,
    Key: key,
    Body: fileContent,
    ContentType: mimeType,
    ACL: isPublic ? 'public-read' : 'private',
  };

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

const THUMBNAIL_WIDTH_COMMUNITY = 510; // Define your desired thumbnail width
const THUMBNAIL_WIDTH_GENERAL = 350;
// Define target reduction percentage
const TARGET_SIZE_REDUCTION = 0.1; // Reduce size to 90%

export const moveFilesToEntityTypeDirectory = async (
  entityType: string,
  entityRecordId: number,
  filePath: string
): Promise<string> => {
  // Construct new file path
  const trimUrl = removeTempSegment(filePath);
  const newFilePath = `${entityType}/${entityRecordId}/${trimUrl}`;
  let thumbnailPath;

  // Ensure CopySource is properly formatted
  const copySource = encodeURIComponent(`${DIGITAL_OCEAN_BUCKET_NAME}/${filePath}`);

  try {
    // Copy the file to the new location
    await s3
      .copyObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        CopySource: copySource,
        Key: `${newFilePath}`,
      })
      .promise();

    // Delete the original file
    await s3
      .deleteObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: filePath,
      })
      .promise();

    // Generate thumbnail and WebP images
    const originalFile = await s3
      .getObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: newFilePath,
      })
      .promise();

    if (!originalFile.Body) {
      throw resNotFound({ message: notFoundMessage('File') });
    }

    // Original image buffer
    const originalBuffer = originalFile.Body as Buffer;

    // Compress the WebP image to target size reduction
    let quality = 100; // Start with high quality
    let adjustedWebpBuffer = originalBuffer;
    let sizeCheck = originalBuffer.length;

    // Loop to reduce the size to approximately 10%
    while (sizeCheck > originalBuffer.length * TARGET_SIZE_REDUCTION && quality > 0) {
      adjustedWebpBuffer = await sharp(originalBuffer).webp({ quality }).toBuffer();
      sizeCheck = adjustedWebpBuffer.length;
      quality -= 5; // Decrease quality by 5% in each iteration
    }

    // Use sharp to create a thumbnail
    const thumbnailBuffer = await sharp(originalBuffer)
      .resize(
        entityType === ENTITY_TYPE_LABEL_FOR_MEDIA.Blogs
          ? THUMBNAIL_WIDTH_COMMUNITY
          : THUMBNAIL_WIDTH_GENERAL
      )
      .toBuffer();

    // Construct paths for thumbnail and WebP
    const fileName = trimUrl.split('/').pop() || trimUrl; // Extract file name from the path
    const fileNameWithoutExt = fileName.split('.').slice(0, -1).join('.');
    thumbnailPath = `${entityType}/${entityRecordId}/thumb-${fileName}`;
    const webpPath = `${entityType}/${entityRecordId}/${fileNameWithoutExt}.webp`;

    // Upload thumbnail and WebP images to S3
    await s3
      .putObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: thumbnailPath,
        Body: thumbnailBuffer,
        ContentType: 'image/jpeg',
      })
      .promise();

    await s3
      .putObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: webpPath,
        Body: adjustedWebpBuffer,
        ContentType: 'image/webp',
      })
      .promise();
  } catch (error: any) {
    throw error;
  }

  return thumbnailPath;
};

export const generatePresignedUrl = async (filePath: string): Promise<string> => {
  const params = {
    Bucket: DIGITAL_OCEAN_BUCKET_NAME,
    Key: filePath,
    Expires: DIGITAL_OCEAN_URL_EXPIRY_TIME, // URL expiry time in seconds
  };

  return s3Cdn.getSignedUrlPromise('getObject', params);
};

export const removeImage = async (filePath: string): Promise<void> => {
  const paths = generateImagePaths(filePath);

  try {
    await s3
      .deleteObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: paths.original,
      })
      .promise();

    await s3
      .deleteObject({
        Bucket: DIGITAL_OCEAN_BUCKET_NAME,
        Key: paths.thumbnail,
      })
      .promise();
  } catch (error: any) {
    throw error;
  }
};
