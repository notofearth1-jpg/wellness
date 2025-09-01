import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { decryptPayload } from '../middlewares/decryptPayload';
import {
  addNewsletterSubscriptionFn,
  getAllNewsletterSubscriptionFn,
} from '../controllers/newsletter.controller';

export default (app: Router) => {
  app.post(
    '/newsletter-subscription',
    [authentication, decryptPayload],
    addNewsletterSubscriptionFn
  );
  app.get(
    '/newsletter-subscription',
    [authentication, authorization],
    getAllNewsletterSubscriptionFn
  );
};
