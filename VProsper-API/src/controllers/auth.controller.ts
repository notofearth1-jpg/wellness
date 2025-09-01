import { RequestHandler } from 'express';
import {
  authenticateSystemUser,
  changePassword,
  storeCryptoKey,
  refreshAuthorizationToken,
  resendOTP,
  switchInterface,
  verifyOTP,
} from '../services/auth.service';
import { callServiceMethod } from './base.controller';

export const authenticateSystemUserFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, authenticateSystemUser(req), 'authenticateSystemUserFn');
};

export const authenticateAdminUserFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, authenticateSystemUser(req, true), 'authenticateSystemUserFn');
};

export const verifyOTPFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, verifyOTP(req), 'verifyOTPFn');
};

export const resendOTPFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, resendOTP(req), 'resendOTPFn');
};

export const refreshAuthorizationTokenFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, refreshAuthorizationToken(req), 'refreshAuthorizationTokenFn');
};

export const changePasswordFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, changePassword(req), 'changePasswordFn');
};

export const switchInterfaceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, switchInterface(req), 'switchInterfaceFn');
};

export const storeCryptoKeyFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, storeCryptoKey(req), 'storeCryptoKeyFn');
};
