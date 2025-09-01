import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import {
  alternatePhoneRule,
  changeDefaultAddressValidationRule,
  saveUserInformationValidationRule,
} from './profile.rule';

export const saveUserInformationValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, saveUserInformationValidationRule);
};

export const changeDefaultAddressValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, changeDefaultAddressValidationRule);
};

export const alternatePhoneValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, alternatePhoneRule);
};
