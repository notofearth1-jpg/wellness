import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  createMeetingDetailsFn,
  getMeetingDetailsFn,
} from '../controllers/meeting-details.controller';

export default (app: Router) => {
  app.post('/meeting-details', [authentication, authorization], createMeetingDetailsFn);
  app.get('/meeting-details', [authentication, authorization], getMeetingDetailsFn);
};
