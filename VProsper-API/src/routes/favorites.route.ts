import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { addFavoritesValidator } from '../validators/favorites/favorites.validator';
import { CeateFavorites, GetFavoriteByUser } from '../controllers/favorites.controller';

export default (app: Router) => {
  app.post('/favorites', [authentication, authorization, addFavoritesValidator], CeateFavorites);
  app.get('/favorites', [authentication, authorization], GetFavoriteByUser);
};
