import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { addSubscription, getAllSubscriptions } from '../services/subscription.service';

export const addSubscriptionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, addSubscription(req), 'addSubscriptionFn');
};

export const getAllSubscriptionsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSubscriptions(req), 'getAllSubscriptionsFn');
};
