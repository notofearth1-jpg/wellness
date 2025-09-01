import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveServiceSubCategory,
  CreateServiceSubcategory,
  DeleteServiceSubcategory,
  GetAllServiceSubcategory,
  GetServiceSubcategoryById,
  UpdateServiceSubcategory,
} from '../controllers/service-subcategory.cotroller';
import { GetServiceSubCategoryById } from '../controllers/service-category.cotroller';
import { addSubCategoryValidator } from '../validators/service-subcategory/service-subcategory.validater';

export default (app: Router) => {
  app.post(
    '/service-subcategory',
    [authentication, authorization, addSubCategoryValidator],
    CreateServiceSubcategory
  );
  app.get('/service-subcategory', [authentication, authorization], GetAllServiceSubcategory);
  app.get('/service-subcategory/:id', [authentication, authorization], GetServiceSubcategoryById);
  app.put('/service-subcategory/:id', [authentication, authorization], UpdateServiceSubcategory);
  app.delete('/service-subcategory/:id', [authentication, authorization], DeleteServiceSubcategory);
  app.post(
    '/serviceSubcategory-status/:id',
    [authentication, authorization],
    ActiveServiceSubCategory
  );
  app.get(
    '/service-subcategoryById/:id',
    [authentication, authorization],
    GetServiceSubCategoryById
  );
};
