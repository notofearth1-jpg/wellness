import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  AddTrainerFeedbackFn,
  GetAllTrainerFeedbackFn,
} from '../controllers/trainer-feedback.controller';
import { addTrainerFeedbackValidator } from '../validators/trainer-feedback/trainer-feedback.validator';

export default (app: Router) => {
  app.get('/trainer-feedback', [authentication], GetAllTrainerFeedbackFn);
  app.post(
    '/trainer-feedback',
    [authentication, addTrainerFeedbackValidator],
    AddTrainerFeedbackFn
  );
};
