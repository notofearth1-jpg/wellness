import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createSearchHistory, getAllSearchHistory } from '../services/search-history.service';

export const CreateSearchHistory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createSearchHistory(req), 'createSearchHistory');
};

export const GetAllSearchHistory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSearchHistory(req), 'getAllSearchHistory');
};
