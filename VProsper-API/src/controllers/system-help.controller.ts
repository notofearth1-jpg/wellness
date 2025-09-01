import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { activeSystemHelp, createSystemHelp, deleteSystemHelp, getAllSystemHelp, getSystemHelpById, updateSystemHelp } from '../services/system-help.services';

export const CreateSystemHelpFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createSystemHelp(req), 'CreateSystemHelpFn');
};

export const GetAllSystemHelpFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSystemHelp(req), 'getAllServiceCategory');
};

export const GetSystemHelpByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getSystemHelpById(req), 'GetSystemHelpByIdFn');
};

export const UpdateSystemHelpFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateSystemHelp(req), 'UpdateSystemHelpFn');
};

export const DeleteSystemHelpFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteSystemHelp(req), 'DeleteSystemHelpFn');
};

export const ActiveSystemHelpFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeSystemHelp(req), 'ActiveSystemHelpFn');
};
