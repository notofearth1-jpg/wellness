import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveSubscriptionPackage,
  CreateSubscriptionPackage,
  DeleteSubscriptionPackage,
  GetAllSubscriptionPackages,
  GetSubscriptionPackageById,
  UpdateSubscriptionPackage,
} from '../controllers/subscription-packages.controller';
import { AddsubscriptionPackageValidator } from '../validators/subscription-package/subscription-package.validator';

export default (app: Router) => {
  app.post(
    '/subscription-package',
    [authentication, authorization, AddsubscriptionPackageValidator],
    CreateSubscriptionPackage
  );
  app.get('/subscription-package', [authentication, authorization], GetAllSubscriptionPackages);
  app.get('/subscription-package/:id', [authentication, authorization], GetSubscriptionPackageById);
  app.put('/subscription-package/:id', [authentication, authorization, AddsubscriptionPackageValidator], UpdateSubscriptionPackage);
  app.delete(
    '/subscription-package/:id',
    [authentication, authorization],
    DeleteSubscriptionPackage
  );
  app.post('/subscription-package/:id', [authentication, authorization], ActiveSubscriptionPackage);
};
