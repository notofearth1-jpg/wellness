import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { uploadImage } from '../services/upload.service';

export const UploadImage: RequestHandler = (req, res) => {
  callServiceMethod(req, res, uploadImage(req, res), 'uploadImage');
};
