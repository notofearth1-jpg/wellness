import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import { GetAllUsers, activeInactiveUserFn } from '../controllers/users.controller';
import { activeInactiveUserValidator } from '../validators/user/user.validater';

export default (app: Router) => {
  app.get('/users', [authentication, authorization], GetAllUsers);
  app.post(
    '/user/:user_id/active-inactive',
    [authentication, activeInactiveUserValidator],
    activeInactiveUserFn
  );
};
