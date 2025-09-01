import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  generatePresignedUrlService,
  removeImageService,
  uploadImage,
} from '../services/upload.service';

export const uploadImageFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, uploadImage(req, res), 'uploadImageFn');
};

export const generatePresignedUrlFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, generatePresignedUrlService(req, res), 'generatePresignedUrlFn');
};

export const removeImageServiceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, removeImageService(req, res), 'removeImageServiceFn');
};
