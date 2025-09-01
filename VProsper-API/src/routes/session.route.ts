import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  endOfflineSessionFn,
  getAllSessionsFn,
  getSessionByIdFn,
  getSessionMeetingFn,
  sendSessionOTPFn,
  startOfflineSessionFn,
} from '../controllers/session.controller';
import {
  endOfflineSessionValidator,
  startOfflineSessionValidator,
} from '../validators/session/session.validator';

export default (app: Router) => {
  app.get('/sessions', [authentication, authorization], getAllSessionsFn);
  app.get('/sessions/:session_id', [authentication, authorization], getSessionByIdFn);
  app.get('/session-meeting/:session_id', [authentication, authorization], getSessionMeetingFn);
  app.post(
    '/start-offline-session/:session_id',
    [authentication, authorization, startOfflineSessionValidator],
    startOfflineSessionFn
  );
  app.post(
    '/end-offline-session/:session_id',
    [authentication, authorization, endOfflineSessionValidator],
    endOfflineSessionFn
  );
  app.post('/send-session-otp', [authentication, authorization], sendSessionOTPFn);
};
