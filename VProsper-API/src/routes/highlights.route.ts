import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveInActiveHighlights,
  CreateHighlights,
  DeleteHighlights,
  GetAllHighlights,
  GetHighlightsById,
  UpdateHighlights,
} from '../controllers/highlights.controller';

export default (app: Router) => {
  app.post('/highlights', [authentication, authorization], CreateHighlights);
  app.get('/highlights', [authentication, authorization], GetAllHighlights);
  app.get('/highlights/:id', [authentication, authorization], GetHighlightsById);
  app.put('/highlights/:id', [authentication, authorization], UpdateHighlights);
  app.delete('/highlights/:id', [authentication, authorization], DeleteHighlights);
  app.post('/highlights/:id', [authentication, authorization], ActiveInActiveHighlights);
};
