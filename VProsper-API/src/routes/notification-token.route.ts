import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  createNotificationTokenFn,
  sendNotificationsToFn,
} from '../controllers/notification-token.controller';

export default (app: Router) => {
  app.post('/notification-token', [authentication, authorization], createNotificationTokenFn);
  app.post('/notification-send', [authentication, authorization], sendNotificationsToFn);
};
