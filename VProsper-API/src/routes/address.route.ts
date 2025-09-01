import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  createAddressFn,
  getAllAddressByIdFn,
  getAllAddressFn,
  getDefaultAddressFn,
  updateUserAddressFn,
} from '../controllers/address.controller';
import { addressValidator } from '../validators/address/address.validator';

export default (app: Router) => {
  app.post('/address', [authentication, authorization, addressValidator], createAddressFn);
  app.get('/address', [authentication, authorization], getAllAddressFn);
  app.get('/address/:id', [authentication, authorization], getAllAddressByIdFn);
  app.put('/address/:id', [authentication, authorization, addressValidator], updateUserAddressFn);
  app.get('/default-address', [authentication, authorization], getDefaultAddressFn);
};
