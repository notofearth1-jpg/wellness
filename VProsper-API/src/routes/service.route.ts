import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveService,
  CreateService,
  DeleteService,
  GetAllService,
  GetAllServiceById,
  GetAllServiceBySubcategory,
  GetFaqsForService,
  UpdateService,
  getAllRelatedServiceFn,
  getAllServiceByCategoryFn,
  getCostSummaryForServiceFn,
  getServiceScheduleInfoFn,
} from '../controllers/service.controller';
import { addServiceValidator } from '../validators/service/service.validater';

export default (app: Router) => {
  app.post('/service', [authentication, authorization, addServiceValidator], CreateService);
  app.get('/service', [authentication, authorization], GetAllService);
  app.put('/service/:id', [authentication, authorization], UpdateService);
  app.delete('/service/:id', [authentication, authorization], DeleteService);
  app.get('/serviceBySubcategory/:id', [authentication, authorization], GetAllServiceBySubcategory);
  app.get('/service/:id', [authentication, authorization], GetAllServiceById);
  app.get('/svcfaq/:id', [authentication, authorization], GetFaqsForService);
  app.post('/serviceStatus/:id', [authentication, authorization], ActiveService);
  app.get(
    '/service/:service_id/schedule-info',
    [authentication, authorization],
    getServiceScheduleInfoFn
  );
  app.get(
    '/service/:service_id/payment_summary',
    [authentication, authorization],
    getCostSummaryForServiceFn
  );
  app.get('/service-by-category', [authentication, authorization], getAllServiceByCategoryFn);
  app.get('/related-service/:id', [authentication, authorization], getAllRelatedServiceFn);
};
