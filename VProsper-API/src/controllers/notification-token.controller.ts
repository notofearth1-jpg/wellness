import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createNotificationToken,
  sendNotificationsTo,
} from '../services/push-notifications.service';

export const createNotificationTokenFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createNotificationToken(req), 'createNotificationTokenFn');
};

export const sendNotificationsToFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, sendNotificationsTo(req), 'sendNotificationsToFn');
};
