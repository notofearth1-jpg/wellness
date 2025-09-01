import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import { addTrainerScheduleRules, updateTrainerScheduleRules } from './trainer.rules';

export const addTrainerScheduleValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, addTrainerScheduleRules);
};

export const updateTrainerScheduleValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, updateTrainerScheduleRules);
};
