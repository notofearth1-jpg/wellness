import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { generateZoomSignatureFn } from '../controllers/zoom.controller';

export default (app: Router) => {
  app.post('/generate-signature', [authentication, authorization], generateZoomSignatureFn);
};
