import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { createEventRegistrationFn, getAllEventRegistrationsFn } from '../controllers/event-registration.controller';
import { AddEventRegistrationValidator } from '../validators/event/event.registration';

export default (app: Router) => {
  app.post('/event-registration', [authentication, AddEventRegistrationValidator], createEventRegistrationFn);
  app.get('/event/:id/registrations', [authentication, authorization], getAllEventRegistrationsFn);
};
