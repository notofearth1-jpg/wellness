import { RequestHandler } from 'express';
import { getAllIntervalUnitTypes } from '../services/interval-unit-types.service';
import { callServiceMethod } from './base.controller';

export const GetAllIntervalUnitTypes: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllIntervalUnitTypes(req), 'getAllIntervalUnitTypes');
};
