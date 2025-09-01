import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { GetAllHelpCategory } from '../controllers/help-category.controller';

export default (app: Router) => {
  app.get('/help-category', [authentication, authorization], GetAllHelpCategory);
};
