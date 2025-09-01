import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveEvent,
  CreateEvent,
  DeleteEvent,
  GetAllEvents,
  GetEventById,
  UpdateEvent,
} from '../controllers/events.controller';
import { AddEventValidator } from '../validators/event/event.validator';

export default (app: Router) => {
  app.post('/event', [authentication, authorization, AddEventValidator], CreateEvent);
  app.get('/event', [authentication, authorization], GetAllEvents);
  app.put('/event/:id', [authentication, authorization], UpdateEvent);
  app.get('/event/:id', [authentication, authorization], GetEventById);
  app.delete('/event/:id', [authentication, authorization], DeleteEvent);
  app.post('/active-event/:id', [authentication, authorization], ActiveEvent);
};
