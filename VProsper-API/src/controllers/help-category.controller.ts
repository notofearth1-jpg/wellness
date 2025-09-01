import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { getAllHelpCategory } from '../services/help-category.service';

export const GetAllHelpCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllHelpCategory(req), 'getAllHelpCategory');
};
