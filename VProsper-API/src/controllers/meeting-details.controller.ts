import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createMeetingDetails, getMeetingDetails } from '../services/meeting-details.service';

export const createMeetingDetailsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createMeetingDetails(req), 'createMeetingDetailsFn');
};

export const getMeetingDetailsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getMeetingDetails(req), 'getMeetingDetailsFn');
};
