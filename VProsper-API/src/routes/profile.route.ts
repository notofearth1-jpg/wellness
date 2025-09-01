import { Router } from 'express';
import {
  GetTrainerInformationFn,
  SaveTrainerInformationFn,
  changeDefaultAddressFn,
  deleteAddressFn,
  deleteUserFn,
  getGeocodeFn,
  getLocationFn,
  getProfileMenuItemsFn,
  getTrainerByIdFn,
  getUserInformationFn,
  saveUserInformationFn,
  sendAlternateOTPFn,
} from '../controllers/profile.controller';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  alternatePhoneValidator,
  changeDefaultAddressValidator,
  saveUserInformationValidator,
} from '../validators/profile/profile.validator';
import { decryptPayload } from '../middlewares/decryptPayload';

export default (app: Router) => {
  app.post(
    '/user-information',
    [authentication, authorization, decryptPayload, saveUserInformationValidator],
    saveUserInformationFn
  );

  app.get('/user-information', [authentication, authorization], getUserInformationFn);
  app.post(
    '/change-default-address',
    [authentication, authorization, changeDefaultAddressValidator],
    changeDefaultAddressFn
  );
  app.delete('/address/:id', [authentication, authorization], deleteAddressFn);

  app.post(
    '/trainer-information',
    [authentication, authorization, decryptPayload],
    SaveTrainerInformationFn
  );

  app.get('/trainer-information', [authentication, authorization], GetTrainerInformationFn);
  app.get('/trainer-information/:id', [authentication], getTrainerByIdFn);
  app.get('/pmi', [authentication, authorization], getProfileMenuItemsFn);
  app.post('/delete-user', [authentication, authorization], deleteUserFn);
  app.post('/geocode', [authentication, authorization], getGeocodeFn);
  app.post('/geo-location', [authentication, authorization], getLocationFn);
  app.post(
    '/alternate-otp',
    [authentication, authorization, decryptPayload, alternatePhoneValidator],
    sendAlternateOTPFn
  );
};
