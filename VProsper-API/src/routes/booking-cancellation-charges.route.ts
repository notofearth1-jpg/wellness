import { Router } from 'express';
import { getAllCites } from '../controllers/city.controller';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveBookingCancellationCharges,
  CreateBookingCancellationCharges,
  DeleteBookingCancellationCharges,
  GetAllBookingCancellationCharges,
  GetBookingCancellationChargesById,
  UpdateBookingCancellationCharges,
} from '../controllers/booking-cancellation-charges.controller';
import { addBookingCancellationValidator } from '../validators/booking-cancellation/booking-cancellation.validater';

export default (app: Router) => {
  app.post(
    '/booking-cancellationCharges',
    [authentication, authorization, addBookingCancellationValidator],
    CreateBookingCancellationCharges
  );

  app.get(
    '/booking-cancellationCharges',
    [authentication, authorization],
    GetAllBookingCancellationCharges
  );

  app.get(
    '/booking-cancellationCharges/:id',
    [authentication, authorization],
    GetBookingCancellationChargesById
  );

  app.put(
    '/booking-cancellationCharges/:id',
    [authentication, authorization],
    UpdateBookingCancellationCharges
  );

  app.delete(
    '/booking-cancellationCharges/:id',
    [authentication, authorization],
    DeleteBookingCancellationCharges
  );

  app.post(
    '/booking-cancellationCharges/:id',
    [authentication, authorization],
    ActiveBookingCancellationCharges
  );
};
