import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  addBooking,
  cancelBooking,
  getAllBookings,
  getBookingById,
  getGrievanceBookings,
  getBookingCancellationCharge,
  checkFreeServiceBookingAttemptsByUser,
} from '../services/booking.service';

export const addBookingFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, addBooking(req), 'addBookingFn');
};

export const getAllBookingsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllBookings(req), 'getAllBookingsFn');
};

export const getBookingByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getBookingById(req), 'getBookingByIdFn');
};

export const cancelBookingFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, cancelBooking(req), 'cancelBookingFn');
};

export const getGrievanceBookingsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getGrievanceBookings(req), 'getGrievanceBookingsFn');
};

export const getBookingCancellationChargeFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getBookingCancellationCharge(req), 'getBookingCancellationChargeFn');
};

export const checkFreeServiceBookingAttemptsByUserFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    checkFreeServiceBookingAttemptsByUser(req),
    'checkFreeServiceBookingAttemptsByUserFn'
  );
};
