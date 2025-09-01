import { Router } from 'express';
import {
  authenticateAdminUserFn,
  authenticateSystemUserFn,
  changePasswordFn,
  refreshAuthorizationTokenFn,
  resendOTPFn,
  storeCryptoKeyFn,
  switchInterfaceFn,
  verifyOTPFn,
} from '../controllers/auth.controller';
import { authentication, authorization, publicAuthentication } from '../middlewares/authenticate';
import {
  adminLoginValidator,
  changePasswordnValidator,
  loginValidator,
  refreshTokenValidator,
  resendOTPValidator,
  verifyOTPValidator,
} from '../validators/auth/auth.validator';
import { decryptAsymmetricCryptoPayload, decryptPayload } from '../middlewares/decryptPayload';

export default (app: Router) => {
  app.post(
    '/account',
    [authentication, decryptPayload, adminLoginValidator],
    authenticateAdminUserFn
  );
  app.post('/login', [authentication, decryptPayload, loginValidator], authenticateSystemUserFn);
  app.post('/verify-otp', [authentication, decryptPayload, verifyOTPValidator], verifyOTPFn);
  app.post('/resend-otp', [authentication, decryptPayload ,resendOTPValidator], resendOTPFn);

  app.post(
    '/refresh-authorization-token',
    [authentication, refreshTokenValidator],
    refreshAuthorizationTokenFn
  );
  app.post(
    '/change-password',
    [authentication, authorization, decryptPayload, changePasswordnValidator],
    changePasswordFn
  );
  app.post('/switch-interface', [authentication, authorization], switchInterfaceFn);
  app.post('/cpr', [publicAuthentication, decryptAsymmetricCryptoPayload], storeCryptoKeyFn);
};
