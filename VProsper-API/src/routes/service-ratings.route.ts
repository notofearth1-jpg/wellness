import { } from './../controllers/grievance.controller';
import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { AddServiceRatingFn, GetFeedBackTagsFn, GetServiceRatingsFn } from '../controllers/service-rating.controller';
import { addServiceRatingValidator } from '../validators/service-rating/service-rating.validator';

export default (app: Router) => {
    app.get('/service/:service_id/feedback-tags', [authentication], GetFeedBackTagsFn);
    app.post('/service/feedback', [authentication,addServiceRatingValidator], AddServiceRatingFn);
    app.get('/service-ratings/:id', [authentication],GetServiceRatingsFn)
  };