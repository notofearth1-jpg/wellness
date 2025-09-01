import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveFaqs,
  CreateFaqs,
  DeleteFaqs,
  GetAllFaqs,
  GetFaqsById,
  getGeneralFaqs,
  UpdateFaqs,
} from '../controllers/faqs.controller';
import { addFaqsValidator } from '../validators/faqs/faqs.validater';

export default (app: Router) => {
  app.post('/faqs', [authentication, authorization, addFaqsValidator], CreateFaqs);
  app.get('/faqs', [authentication, authorization], GetAllFaqs);
  app.get('/gen-faqs', [authentication, authorization], getGeneralFaqs);
  app.get('/faqs/:id', [authentication, authorization], GetFaqsById);
  app.put('/faqs/:id', [authentication, authorization], UpdateFaqs);
  app.delete('/faqs/:id', [authentication, authorization], DeleteFaqs);
  app.post('/faqs-status/:id', [authentication, authorization], ActiveFaqs);
};
