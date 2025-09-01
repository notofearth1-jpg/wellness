import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateServiceTimeSlot,
  GetAllServiceTimeSlot,
  GetServiceTimeSlotById,
  getAvailableBookingDatesForServiceFn,
  getTimeSlotsForServiceBookingFn,
} from '../controllers/time-slot.controller';

export default (app: Router) => {
  app.post('/time-slot', [authentication, authorization], CreateServiceTimeSlot);
  app.get('/time-slot', [authentication, authorization], GetAllServiceTimeSlot);
  app.get('/time-slot/:id', [authentication, authorization], GetServiceTimeSlotById);
  app.get('/service-timeslots', [authentication, authorization], getTimeSlotsForServiceBookingFn);
  app.get('/service-dates', [authentication, authorization], getAvailableBookingDatesForServiceFn);
};
