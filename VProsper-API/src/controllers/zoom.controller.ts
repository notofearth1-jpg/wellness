import { RequestHandler } from 'express';
import { uploadImage } from '../services/upload.service';
import { callServiceMethod } from './base.controller';
import { generateZoomSignature } from '../services/zoom.service';

export const generateZoomSignatureFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, generateZoomSignature(req, res), 'generateZoomSignatureFn');
};
