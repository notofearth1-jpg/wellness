import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  addTrainerSchedule,
  deleteTrainerSchedule,
  getAllTrainerBankInfo,
  getAllTrainerSchedule,
  getAvailableServiceForTrainer,
  getTrainerBankInfoByTrainerId,
  getTrainerSchedule,
  saveTrainerBankInfo,
  updateTrainerBankInfo,
  updateTrainerSchedule,
} from '../services/trainer.service';

export const addTrainerScheduleFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, addTrainerSchedule(req), 'addTrainerScheduleFn');
};

export const updateTrainerScheduleFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateTrainerSchedule(req), 'updateTrainerScheduleFn');
};

export const deleteTrainerScheduleFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteTrainerSchedule(req), 'deleteTrainerScheduleFn');
};

export const getAllTrainerScheduleFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTrainerSchedule(req), 'getAllTrainerScheduleFn');
};

export const getTrainerScheduleFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getTrainerSchedule(req), 'getTrainerScheduleFn');
};

export const saveTrainerBankInfoFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, saveTrainerBankInfo(req), 'saveTrainerBankInfoFn');
};

export const updateTrainerBankInfoFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateTrainerBankInfo(req), 'updateTrainerBankInfoFn');
};

export const getTrainerBankInfoByTrainerIdFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getTrainerBankInfoByTrainerId(req),
    'getTrainerBankInfoByTrainerIdFn'
  );
};

export const getAllTrainerBankInfoFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTrainerBankInfo(req), 'getAllTrainerBankInfoFn');
};

export const getAvailableServiceForTrainerFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAvailableServiceForTrainer(req),
    'getAvailableServiceForTrainerFn'
  );
};
