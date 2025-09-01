import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { activeInactiveUser, getAllUsers } from '../services/users.service';

export const GetAllUsers: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllUsers(req), 'getAllUsers');
};

export const activeInactiveUserFn: RequestHandler = (req, res) =>
  callServiceMethod(req, res, activeInactiveUser(req), 'activeInactiveUserFn');
