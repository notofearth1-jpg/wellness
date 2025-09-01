import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addFavoritesRules } from './favorites.rule';

export const addFavoritesValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addFavoritesRules, res, next);
};
