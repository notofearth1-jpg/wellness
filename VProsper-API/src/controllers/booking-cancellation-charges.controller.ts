import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeBookingCancellationCharges,
  createBookingCancellationCharges,
  deleteBookingCancellationCharges,
  getAllBookingCancellationCharges,
  getBookingCancellationChargesById,
  updateBookingCancellationCharges,
} from '../services/booking-cancellation-charges.service';

export const CreateBookingCancellationCharges: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    createBookingCancellationCharges(req),
    'createBookingCancellationCharges'
  );
};

export const GetAllBookingCancellationCharges: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getAllBookingCancellationCharges(req),
    'getAllBookingCancellationCharges'
  );
};

export const GetBookingCancellationChargesById: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getBookingCancellationChargesById(req),
    'getBookingCancellationChargesById'
  );
};

export const UpdateBookingCancellationCharges: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    updateBookingCancellationCharges(req),
    'updateBookingCancellationCharges'
  );
};

export const DeleteBookingCancellationCharges: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    deleteBookingCancellationCharges(req),
    'deleteBookingCancellationCharges'
  );
};

export const ActiveBookingCancellationCharges: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    activeBookingCancellationCharges(req),
    'activeBookingCancellationCharges'
  );
};
