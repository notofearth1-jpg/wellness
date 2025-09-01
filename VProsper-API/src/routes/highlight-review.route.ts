import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateHighlightReview,
  UpdateHighlightReview,
} from '../controllers/highlight-review.controller';

export default (app: Router) => {
  app.post('/hl-review', [authentication, authorization], CreateHighlightReview);
  app.put('/hl-review/:id', [authentication, authorization], UpdateHighlightReview);
};
