import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import { endOfflineSessionRules, startOfflineSessionRules } from './session.rules';

export const startOfflineSessionValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, startOfflineSessionRules);
};

export const endOfflineSessionValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, endOfflineSessionRules);
};
