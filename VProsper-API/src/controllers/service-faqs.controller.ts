import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createServiceFaqs, deleteServiceFaqs } from '../services/service-faqs.service';

export const CreateServiceFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createServiceFaqs(req), 'createServiceFaqs');
};

export const DeleteServiceFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteServiceFaqs(req), 'deleteServiceFaqs');
};
