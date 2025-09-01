import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { CreateServiceFaqs, DeleteServiceFaqs } from '../controllers/service-faqs.controller';

export default (app: Router) => {
  app.post('/service-faqs', [authentication, authorization], CreateServiceFaqs);
  app.delete('/service-faqs/:id', [authentication, authorization], DeleteServiceFaqs);
};
