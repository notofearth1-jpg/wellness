import { RequestHandler } from 'express';
import {
  clientDecryptData,
  decryptAsymmetricCryptoText,
  resBadRequest,
} from '../utils/shared-functions';
import {
  BAD_REQUEST_CODE,
  INTERNAL_SERVER_ERROR,
  UNPROCESSABLE_ENTITY_CODE,
} from '../utils/app-messages';
import { ENCRYPTION_DECRYPTION_FAIL } from '../utils/app-constants';

export const decryptPayload: RequestHandler = async (req, res, next) => {
  try {
    const decryptData = await clientDecryptData(req.body.payload, req.headers?.['x-cck']);

    if (
      decryptData.code === UNPROCESSABLE_ENTITY_CODE &&
      decryptData.data === ENCRYPTION_DECRYPTION_FAIL
    ) {
      return res.status(decryptData.code).send(decryptData);
    }

    req.body = JSON.parse(decryptData.data);

    next();
  } catch (err) {
    return res.status(BAD_REQUEST_CODE).send(resBadRequest({ message: INTERNAL_SERVER_ERROR }));
  }
};

export const decryptAsymmetricCryptoPayload: RequestHandler = async (req, res, next) => {
  try {
    const encryptedPayload = decryptAsymmetricCryptoText(req.body.payload);

    req.body = JSON.parse(encryptedPayload);

    next();
  } catch (err) {
    return res.status(BAD_REQUEST_CODE).send(resBadRequest({ message: INTERNAL_SERVER_ERROR }));
  }
};
