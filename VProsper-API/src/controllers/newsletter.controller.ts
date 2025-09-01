import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  addNewsletterSubscription,
  getAllNewsletterSubscription,
} from '../services/newsletter.service';

export const addNewsletterSubscriptionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, addNewsletterSubscription(req), 'addNewsletterSubscriptionFn');
};

export const getAllNewsletterSubscriptionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllNewsletterSubscription(req), 'getAllNewsletterSubscriptionFn');
};
