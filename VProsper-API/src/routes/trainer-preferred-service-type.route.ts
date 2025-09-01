import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateTrainerPreferredServiceType,
  DeleteTrainerPreferredServiecType,
  GetAllTrainerPreferredServiecType,
  getAllTrainerRemainingSkillsFn,
} from '../controllers/trainer-preferred-service-type.controller';

export default (app: Router) => {
  app.post(
    '/trainer-preferred-service',
    [authentication, authorization],
    CreateTrainerPreferredServiceType
  );
  app.get(
    '/trainer-preferred-service',
    [authentication, authorization],
    GetAllTrainerPreferredServiecType
  );
  app.delete(
    '/trainer-preferred-service/:id',
    [authentication, authorization],
    DeleteTrainerPreferredServiecType
  );
  app.get(
    '/remaining-trainer-preferred-service',
    [authentication, authorization],
    getAllTrainerRemainingSkillsFn
  );
};
