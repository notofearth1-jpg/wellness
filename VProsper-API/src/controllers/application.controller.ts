import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  changeApplicationStatus,
  generateApplicationKeyCode,
  getAllApplications,
  getApplication,
  getApplicationReviewLogs,
  getUserTrainerApplication,
  saveUserTrainerApplication,
} from '../services/application.service';

export const saveUserTrainerApplicationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, saveUserTrainerApplication(req), 'saveUserTrainerApplicationFn');
};

export const getUserTrainerApplicationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getUserTrainerApplication(req), 'getUserTrainerApplicationFn');
};

export const generateApplicationKeyCodeFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, generateApplicationKeyCode(req), 'generateApplicationKeyCodeFn');
};

export const getAllApplicationsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllApplications(req), 'getAllApplicationsFn');
};

export const getApplicationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getApplication(req), 'getApplicationFn');
};

export const changeApplicationStatusFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, changeApplicationStatus(req), 'changeApplicationStatusFn');
};

export const getApplicationReviewLogsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getApplicationReviewLogs(req), 'getApplicationReviewLogsFn');
};
