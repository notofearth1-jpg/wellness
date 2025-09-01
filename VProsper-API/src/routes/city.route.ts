import { Router } from 'express';
import { getAllCites } from '../controllers/city.controller';
import { authentication, authorization } from '../middlewares/authenticate';

export default (app: Router) => {
  app.get('/cites', [authentication, authorization], getAllCites);
};
