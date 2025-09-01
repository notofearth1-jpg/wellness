import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addInquiryRule } from './inquiry.rules';

export const addInquiryValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addInquiryRule, res, next);
};
