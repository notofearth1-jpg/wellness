import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { addSubscriptionFn, getAllSubscriptionsFn } from '../controllers/subscription.controller';
import { addSubscriptionValidator } from '../validators/subscription/subscription.validator';

export default (app: Router) => {
  app.post(
    '/subscription',
    [authentication, authorization, addSubscriptionValidator],
    addSubscriptionFn
  );

  app.get('/subscription', [authentication, authorization], getAllSubscriptionsFn);
};
