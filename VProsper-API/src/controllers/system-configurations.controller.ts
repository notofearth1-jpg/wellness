import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createUserPreferenceTheme,
  getAllSystemConfigurations,
  getAppContent,
  getSystemConfigurationsByKey,
  getUserTheme,
  systemConfigurationUpdate,
} from '../services/system-configurations.service';

export const GetAllSystemConfigurations: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSystemConfigurations(req), 'getAllSystemConfigurations');
};

export const GetSystemConfigurationsByKey: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getSystemConfigurationsByKey(req), 'getSystemConfigurationsByKey');
};

export const SystemConfigurationUpdate: RequestHandler = (req, res) => {
  callServiceMethod(req, res, systemConfigurationUpdate(req), 'systemConfigurationUpdate');
};

export const getAppContentFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAppContent(req), 'getAppContentFn');
};

export const getUserThemeFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getUserTheme(req), 'getUserThemeFn');
};

export const createUserPreferenceThemeFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createUserPreferenceTheme(req), 'createUserPreferenceThemeFn');
};
