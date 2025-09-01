import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateServiceCategory,
  DeleteServiceCategory,
  GetAllServiceCategory,
  GetServiceCategoryById,
  UpdateServiceCategory,
} from '../controllers/service-category.cotroller';
import { ActiveServiceCategory } from '../controllers/service.controller';
import { addCategoryValidator } from '../validators/service-category/service-category.validater';

export default (app: Router) => {
  app.post(
    '/service-category',
    [authentication, authorization, addCategoryValidator],
    CreateServiceCategory
  );
  app.get('/service-category', [authentication, authorization], GetAllServiceCategory);
  app.get('/service-category/:id', [authentication, authorization], GetServiceCategoryById);
  app.put('/service-category/:id', [authentication, authorization], UpdateServiceCategory);
  app.delete('/service-category/:id', [authentication, authorization], DeleteServiceCategory);
  app.post('/serviceCategory-status/:id', [authentication, authorization], ActiveServiceCategory);
};
