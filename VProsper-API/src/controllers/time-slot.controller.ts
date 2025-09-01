import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createServiceTimeSlot,
  getAllServiceTimeSlot,
  getAvailableBookingDatesForService,
  getServiceTimeSlotById,
  getTimeSlotsForServiceBooking,
} from '../services/time-slot.service';

export const CreateServiceTimeSlot: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createServiceTimeSlot(req), 'createServiceTimeSlot');
};

export const GetAllServiceTimeSlot: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceTimeSlot(req), 'getAllServiceTimeSlot');
};

export const GetServiceTimeSlotById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceTimeSlotById(req), 'getServiceTimeSlotById');
};

export const getTimeSlotsForServiceBookingFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getTimeSlotsForServiceBooking(req),
    'getTimeSlotsForServiceBookingFn'
  );
};

export const getAvailableBookingDatesForServiceFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAvailableBookingDatesForService(req),
    'getAvailableBookingDatesForServiceFn'
  );
};
