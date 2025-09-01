import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addTrainerCertificate } from './trainer-certificate.rule';

export const addTrainerCertificateValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addTrainerCertificate, res, next);
};
