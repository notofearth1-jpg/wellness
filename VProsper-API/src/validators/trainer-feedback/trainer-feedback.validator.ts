import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addTrainerFeedbackRule } from './trainer-feedback.rule';

export const addTrainerFeedbackValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addTrainerFeedbackRule, res, next);
};
