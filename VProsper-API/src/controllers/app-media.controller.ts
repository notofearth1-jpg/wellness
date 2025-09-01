import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createAppMedia, deleteAppMedia, getAllAppMedia, updateAppMedia } from '../services/app-media.service';

export const CreateAppMedia: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createAppMedia(req), 'createAppMedia');
};

export const GetAllAppMedia: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllAppMedia(req), 'getAllAppMedia');
};

export const UpdateAppMedia: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateAppMedia(req), 'updateAppMedia');
};

export const DeleteAppMedia: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteAppMedia(req), 'deleteFaqs');
};
