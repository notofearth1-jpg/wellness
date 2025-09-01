import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import { addBookingRules, cancelBookingRules } from './booking.rules';

export const addBookingValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, addBookingRules);
};

export const cancelBookingValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, cancelBookingRules);
};
