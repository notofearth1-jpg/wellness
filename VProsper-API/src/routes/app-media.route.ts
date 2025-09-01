import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateAppMedia,
  DeleteAppMedia,
  GetAllAppMedia,
  UpdateAppMedia,
} from '../controllers/app-media.controller';

export default (app: Router) => {
  app.post('/app-media', [authentication, authorization], CreateAppMedia);
  app.get('/app-media', [authentication, authorization], GetAllAppMedia);
  app.put('/app-media/:id', [authentication, authorization], UpdateAppMedia);
  app.delete('/app-media/:id', [authentication, authorization], DeleteAppMedia);
};
