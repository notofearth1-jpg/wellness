import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { addTrainerFeedback, getAllTrainerFeedback } from '../services/trainer-feedback.service';

  export const AddTrainerFeedbackFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, addTrainerFeedback(req), 'AddTrainerFeedbackFn');
  };
  
  export const GetAllTrainerFeedbackFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, getAllTrainerFeedback(req), 'GetAllTrainerFeedbackFn');
  }

