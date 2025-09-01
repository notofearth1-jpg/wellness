import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addEventRules } from './event.rule';

export const AddEventValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addEventRules, res, next);
};
