import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addEventRegistrationRules } from './event.registraion.rule';

export const AddEventRegistrationValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addEventRegistrationRules, res, next);
};
