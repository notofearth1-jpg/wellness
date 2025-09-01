import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { activeSystemHelpRule, addSystemHelpRule } from './help.rules';

export const addSystemHelpValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addSystemHelpRule, res, next);
};


export const activeSystemHelpValidator: RequestHandler = (req, res, next) => {
    modelValidations(req.body, activeSystemHelpRule, res, next);
  };