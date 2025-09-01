import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateTrainerPreferredLocations,
  DeletePreferredLocations,
  GetAllTrainerPreferredLocations,
  GetTrainerDefaultLocation,
  getAllTrainerRemainingLocationFn,
} from '../controllers/trainer-preferred-location.controller';

export default (app: Router) => {
  app.post(
    '/trainer-preferred-locations',
    [authentication, authorization],
    CreateTrainerPreferredLocations
  );
  app.get(
    '/trainer-preferred-locations',
    [authentication, authorization],
    GetAllTrainerPreferredLocations
  );
  app.get('/trainer-default-location', [authentication, authorization], GetTrainerDefaultLocation);
  app.delete(
    '/trainer-preferred-locations/:id',
    [authentication, authorization],
    DeletePreferredLocations
  );
  app.get(
    '/remaining-trainer-preferred-locations',
    [authentication, authorization],
    getAllTrainerRemainingLocationFn
  );
};
