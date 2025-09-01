import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { GetAllCities } from '../services/city.service';

export const getAllCites: RequestHandler = (req, res) => {
  callServiceMethod(req, res, GetAllCities(req), 'getAllCites');
};
