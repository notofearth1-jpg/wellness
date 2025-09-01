import { Router } from 'express';
import {
  getDDListFn,
  logFrontEndErrorFn,
  searchAppContentFn,
} from '../controllers/generic.controller';
import { authentication, authorization } from '../middlewares/authenticate';
import { getDDListValidator } from '../validators/generic/generic.validator';

export default (app: Router) => {
  app.post('/ddl', [authentication, authorization, getDDListValidator], getDDListFn);
  app.post('/err', [authentication], logFrontEndErrorFn);
  app.get('/search', [authentication], searchAppContentFn);
};
