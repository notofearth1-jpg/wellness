import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  endOfflineSession,
  getAllSessions,
  getSessionById,
  getSessionMeeting,
  sendSessionOTP,
  startOfflineSession,
} from '../services/session.service';

export const getAllSessionsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSessions(req), 'getAllSessionsFn');
};

export const getSessionByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getSessionById(req), 'getSessionByIdFn');
};

export const getSessionMeetingFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getSessionMeeting(req), 'getSessionMeetingFn');
};

export const startOfflineSessionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, startOfflineSession(req), 'startOfflineSessionFn');
};

export const endOfflineSessionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, endOfflineSession(req), 'endOfflineSessionFn');
};

export const sendSessionOTPFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, sendSessionOTP(req), 'sendSessionOTPFn');
};
