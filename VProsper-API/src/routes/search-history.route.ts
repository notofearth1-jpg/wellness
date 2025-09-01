import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { CreateSearchHistory, GetAllSearchHistory } from '../controllers/search-history.controller';

export default (app: Router) => {
  app.post('/search-history', [authentication, authorization], CreateSearchHistory);
  app.get('/search-history', [authentication, authorization], GetAllSearchHistory);
};
