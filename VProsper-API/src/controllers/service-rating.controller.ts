import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { addServiceRating, getFeedBackTags, getServiceRatings } from '../services/service-ratings.service';

  export const GetServiceRatingsFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, getServiceRatings(req), 'GetServiceRatingsFn');
  };
  
  export const AddServiceRatingFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, addServiceRating(req), 'AddServiceRatingFn');
  }

  export const GetFeedBackTagsFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, getFeedBackTags(req), 'GetFeedBackTagsFn');
  }
