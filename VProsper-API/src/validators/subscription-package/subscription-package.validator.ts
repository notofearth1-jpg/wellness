import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addsubscriptionPackageRules } from './subscription-package.rule';

export const AddsubscriptionPackageValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addsubscriptionPackageRules, res, next);
};
