import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createEventRegistration, getAllEventRegistrations } from '../services/event-registration.service';

export const createEventRegistrationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createEventRegistration(req), 'createEventRegistration');
};

export const getAllEventRegistrationsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllEventRegistrations(req), 'getAllEventRegistrations');
};