import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createTrainerPreferredServiceType,
  deleteTrainerPreferredServiceType,
  getAllTrainerPreferredServiecType,
  getAllTrainerRemainingSkills,
} from '../services/trainer-preferred-service-type.service';

export const CreateTrainerPreferredServiceType: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    createTrainerPreferredServiceType(req),
    'createTrainerPreferredServiceType'
  );
};

export const GetAllTrainerPreferredServiecType: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAllTrainerPreferredServiecType(req),
    'getAllTrainerPreferredServiecType'
  );
};

export const DeleteTrainerPreferredServiecType: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    deleteTrainerPreferredServiceType(req),
    'deleteTrainerPreferredServiecType'
  );
};

export const getAllTrainerRemainingSkillsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTrainerRemainingSkills(req), 'getAllTrainerRemainingSkillsFn');
};
