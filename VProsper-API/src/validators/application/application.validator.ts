import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import { changeApplicationStatusRules, saveUserTrainerApplicationRules } from './application.rules';

export const saveUserTrainerApplicationValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, saveUserTrainerApplicationRules);
};

export const changeApplicationStatusValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, changeApplicationStatusRules);
};
