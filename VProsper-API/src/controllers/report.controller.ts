import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';

import { getReport } from '../services/report.service';

export const getReportFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getReport(req), 'getReportFn');
};
