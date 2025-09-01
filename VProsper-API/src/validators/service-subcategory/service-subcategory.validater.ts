import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addSubCategoryRules } from './service-subcategory.rule';

export const addSubCategoryValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addSubCategoryRules, res, next);
};
