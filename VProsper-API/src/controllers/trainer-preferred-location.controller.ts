import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createTrainerPreferredLocations,
  deletePreferredLocations,
  getAllTrainerPreferredLocations,
  getAllTrainerRemainingLocation,
  getTrainerDefaultLocation,
} from '../services/trainer-preferred-location.service';

export const CreateTrainerPreferredLocations: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    createTrainerPreferredLocations(req),
    'createTrainerPreferredLocations'
  );
};

export const GetAllTrainerPreferredLocations: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAllTrainerPreferredLocations(req),
    'getAllTrainerPreferredLocations'
  );
};

export const GetTrainerDefaultLocation: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getTrainerDefaultLocation(req),
    'GetTrainerDefaultLocation'
  );
};

export const DeletePreferredLocations: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deletePreferredLocations(req), 'deletePreferredLocations');
};

export const getAllTrainerRemainingLocationFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAllTrainerRemainingLocation(req),
    'getAllTrainerRemainingLocationFn'
  );
};
