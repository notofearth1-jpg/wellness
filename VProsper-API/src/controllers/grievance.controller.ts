import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createGrievance,
  createGrievanceConversation,
  getAllGrievances,
  getGrievanceById,
  markReadGrievanceConversation,
  updateGrievance,
  updateGrievanceConversation,
} from '../services/grievances.service';

export const GetAllGrievancesFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllGrievances(req), 'GetAllGrievancesFn');
};

export const GetGrievanceByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getGrievanceById(req), 'GetGrievanceByIdFn');
};

export const CreateGrievanceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createGrievance(req), 'CreateGrievanceFn');
};

export const UpdateGrievanceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateGrievance(req), 'UpdateGrievanceFn');
};

export const CreateGrievanceConversationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createGrievanceConversation(req), 'CreateGrievanceConversationFn');
};

export const UpdateGrievanceConversationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateGrievanceConversation(req), 'UpdateGrievanceConversationFn');
};

export const markReadGrievanceConversationFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    markReadGrievanceConversation(req),
    'markReadGrievanceConversationFn'
  );
};
