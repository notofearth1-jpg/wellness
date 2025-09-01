import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addBlogRules } from './blog.rules';

export const addBlogRulesValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addBlogRules, res, next);
};
