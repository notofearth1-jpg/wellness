import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import {
  adminLoginValidationRule,
  changePasswordnValidationRule,
  loginValidationRule,
  refreshTokenValidationRule,
  resendOtpRule,
  verifyOtpRule,
} from './auth.rules';

export const loginValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, loginValidationRule);
};

export const adminLoginValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, adminLoginValidationRule);
};

export const verifyOTPValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, verifyOtpRule);
};

export const resendOTPValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, resendOtpRule);
};

export const refreshTokenValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, refreshTokenValidationRule);
};

export const changePasswordnValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, changePasswordnValidationRule);
};
