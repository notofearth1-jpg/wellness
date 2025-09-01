import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { createSessionCourseEntryFn } from '../controllers/session-course-completed-topics.controller';

export default (app: Router) => {
  app.post('/session-course', [authentication, authorization], createSessionCourseEntryFn);
};
