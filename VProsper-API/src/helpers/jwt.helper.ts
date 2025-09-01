import {
  JWT_EXPIRED_ERROR_NAME,
  JWT_SECRET_KEY,
  USER_JWT_EXPIRATION_TIME,
} from '../utils/app-constants';
import jwt from 'jsonwebtoken';
import { resSuccess, resUnauthorizedAccess } from '../utils/shared-functions';
import { ICreateUserJWT } from '../data/types/jwt/jwt.type';
import { IJWTTokenRes } from '../data/interfaces/jwt/jwt.interface';

export const createUserJWT: ICreateUserJWT = (payload) => {
  const token = jwt.sign(payload.data, JWT_SECRET_KEY, {
    expiresIn: payload.tokenExpiryHours * 60 * 60,
  });
  const refreshToken = jwt.sign(payload.data, JWT_SECRET_KEY, {
    expiresIn: payload.refreshTokenExpiryHours * 60 * 60,
  });
  return { token, refreshToken };
};

export const createPublicUserJWT = () => {
  const token = jwt.sign({ username: 'VP-PUBLIC-USER', id: 0, role_id: 0 }, JWT_SECRET_KEY);
  return token;
};

export const verifyJWT = (token: string) => {
  try {
    const result = jwt.verify(token, JWT_SECRET_KEY);
    return resSuccess({ data: result });
  } catch (e: any) {
    if (e?.name === JWT_EXPIRED_ERROR_NAME) {
      return resUnauthorizedAccess({
        data: e,
        message: JWT_EXPIRED_ERROR_NAME,
      });
    }
    throw e;
  }
};

export const jwtTokenRes = (token?: string): IJWTTokenRes => {
  try {
    const result = jwt.verify(token || '', JWT_SECRET_KEY);
    return result as IJWTTokenRes;
  } catch (e: any) {
    return { id: -1, role_id: -1 };
  }
};
