import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { GetAllIntervalUnitTypes } from '../controllers/interval-unit-types.controller';

export default (app: Router) => {
  app.get('/interval-units', [authentication, authorization], GetAllIntervalUnitTypes);
};
