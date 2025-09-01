import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { getReportFn } from '../controllers/report.controller';

export default (app: Router) => {
  app.get('/reports', [authentication, authorization], getReportFn);
};
