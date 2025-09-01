import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  changeApplicationStatusFn,
  generateApplicationKeyCodeFn,
  getAllApplicationsFn,
  getApplicationFn,
  getApplicationReviewLogsFn,
  getUserTrainerApplicationFn,
  saveUserTrainerApplicationFn,
} from '../controllers/application.controller';
import {
  changeApplicationStatusValidator,
  saveUserTrainerApplicationValidator,
} from '../validators/application/application.validator';
import { decryptPayload } from '../middlewares/decryptPayload';

export default (app: Router) => {
  app.post(
    '/user/:user_id/trainer/application',
    [authentication, authorization,decryptPayload, saveUserTrainerApplicationValidator],
    saveUserTrainerApplicationFn
  );
  app.get(
    '/user/:user_id/trainer/application',
    [authentication, authorization],
    getUserTrainerApplicationFn
  );
  app.get(
    '/application/:application_id/keycode',
    [authentication, authorization],
    generateApplicationKeyCodeFn
  );
  app.get('/applications', [authentication, authorization], getAllApplicationsFn);
  app.get('/application/:application_id', [authentication, authorization], getApplicationFn);
  app.post(
    '/application/:application_id/status',
    [authentication, authorization, changeApplicationStatusValidator],
    changeApplicationStatusFn
  );
  app.get(
    '/application/:application_id/review-logs',
    [authentication, authorization],
    getApplicationReviewLogsFn
  );
};
