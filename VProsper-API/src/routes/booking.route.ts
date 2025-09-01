import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  addBookingFn,
  cancelBookingFn,
  getAllBookingsFn,
  getBookingByIdFn,
  getGrievanceBookingsFn,
  getBookingCancellationChargeFn,
  checkFreeServiceBookingAttemptsByUserFn,
} from '../controllers/booking.controller';
import {
  addBookingValidator,
  cancelBookingValidator,
} from '../validators/booking/booking.validator';

export default (app: Router) => {
  app.post('/booking', [authentication, authorization, addBookingValidator], addBookingFn);
  app.get('/bookings', [authentication, authorization], getAllBookingsFn);
  app.get('/booking/:booking_id', [authentication, authorization], getBookingByIdFn);
  app.post(
    '/cancel-booking/:booking_id',
    [authentication, authorization, cancelBookingValidator],
    cancelBookingFn
  );
  app.get('/grievance-booking', [authentication, authorization], getGrievanceBookingsFn);
  app.get(
    '/booking-cancellation-charge/:booking_id',
    [authentication, authorization],
    getBookingCancellationChargeFn
  );
  app.post(
    '/check-free-booking',
    [authentication, authorization],
    checkFreeServiceBookingAttemptsByUserFn
  );
};
