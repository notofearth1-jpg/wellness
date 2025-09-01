import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  addTrainerScheduleFn,
  deleteTrainerScheduleFn,
  getAllTrainerBankInfoFn,
  getAllTrainerScheduleFn,
  getAvailableServiceForTrainerFn,
  getTrainerBankInfoByTrainerIdFn,
  getTrainerScheduleFn,
  saveTrainerBankInfoFn,
  updateTrainerBankInfoFn,
  updateTrainerScheduleFn,
} from '../controllers/trainer.controller';
import {
  addTrainerScheduleValidator,
  updateTrainerScheduleValidator,
} from '../validators/trainer/trainer.validator';
import { decryptPayload } from '../middlewares/decryptPayload';

export default (app: Router) => {
  app.post(
    '/trainer/:trainer_id/schedule',
    [authentication, authorization, addTrainerScheduleValidator],
    addTrainerScheduleFn
  );
  app.put(
    '/trainer/:trainer_id/schedule/:schedule_id',
    [authentication, authorization, updateTrainerScheduleValidator],
    updateTrainerScheduleFn
  );
  app.delete(
    '/trainer/:trainer_id/schedule/:schedule_id',
    [authentication, authorization],
    deleteTrainerScheduleFn
  );
  app.get(
    '/trainer/:trainer_id/schedule',
    [authentication, authorization],
    getAllTrainerScheduleFn
  );
  app.get(
    '/trainer/:trainer_id/schedule/:schedule_id',
    [authentication, authorization],
    getTrainerScheduleFn
  );
  app.post(
    '/trainer-bank-info/:trainer_id',
    [authentication, authorization, decryptPayload],
    saveTrainerBankInfoFn
  );
  app.put(
    '/trainer-bank-info/:trainer_bank_info_id',
    [authentication, authorization, decryptPayload],
    updateTrainerBankInfoFn
  );
  app.get(
    '/trainer-bank-info/:trainer_id',
    [authentication, authorization],
    getTrainerBankInfoByTrainerIdFn
  );
  app.get('/trainer-bank-info', [authentication, authorization], getAllTrainerBankInfoFn);
  app.get(
    '/trainer-approved-service',
    [authentication, authorization],
    getAvailableServiceForTrainerFn
  );
};
