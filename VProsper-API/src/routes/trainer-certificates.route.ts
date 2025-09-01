import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateTrainerCertificate,
  DeleteTrainerCertificates,
  GetAllTrainerCertificates,
  GetTrainerCertificateById,
  UpdateTrainerCertificate,
  getAllTc,
} from '../controllers/trainer-certificates.controller';
import { addTrainerCertificateValidator } from '../validators/trainer certificate/trainer-certificate.validator';

export default (app: Router) => {
  app.post(
    '/trainer-certificates',
    [authentication, authorization, addTrainerCertificateValidator],
    CreateTrainerCertificate
  );
  app.get('/trainer-certificates', [authentication, authorization], GetAllTrainerCertificates);
  app.get('/tc', [authentication], getAllTc);

  app.get('/trainer-certificates/:id', [authentication, authorization], GetTrainerCertificateById);

  app.put(
    '/trainer-certificates/:id',
    [authentication, authorization, addTrainerCertificateValidator],
    UpdateTrainerCertificate
  );
  app.delete(
    '/trainer-certificates/:id',
    [authentication, authorization],
    DeleteTrainerCertificates
  );
};
