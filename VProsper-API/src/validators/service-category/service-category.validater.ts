import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addCategoryRules } from './service-category.rule';

export const addCategoryValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addCategoryRules, res, next);
};
