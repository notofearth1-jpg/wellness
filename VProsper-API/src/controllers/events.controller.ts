import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeEvent,
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from '../services/events.service';

export const CreateEvent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createEvent(req), 'createEvent');
};

export const GetAllEvents: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllEvents(req), 'getAllEvents');
};

export const UpdateEvent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateEvent(req), 'updateEvent');
};

export const GetEventById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getEventById(req), 'getEventById');
};

export const DeleteEvent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteEvent(req), 'deleteEvent');
};

export const ActiveEvent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeEvent(req), 'activeEvent');
};
