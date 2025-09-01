import { Request, RequestHandler, Response } from 'express';
import { jwtTokenRes, verifyJWT } from '../helpers/jwt.helper';
import { JWT_EXPIRED_ERROR_NAME } from '../utils/app-constants';
import {
  DEFAULT_STATUS_CODE_ERROR,
  UNAUTHORIZED_ACCESS_CODE,
  BAD_REQUEST_CODE,
  DEFAULT_STATUS_CODE_SUCCESS,
  AUTHORIZATION_TOKEN_IS_REQUIRED,
  notFoundMessage,
} from '../utils/app-messages';
import {
  getMethodIdFromRequest,
  resBadRequest,
  resUnauthorizedAccess,
  resUnknownError,
} from '../utils/shared-functions';
import { PUBLIC_AUTHORIZATION_KEY } from '../config/env.var';
import MenuApiPermission from '../model/menu-api-permission.model';
import RolePermission from '../model/role-permission-access.model';
import RolePermissionAccess from '../model/role-permission.model';

export const publicAuthentication: RequestHandler = (req, res, next) => {
  if (!req.headers.authorization) {
    return res
      .status(BAD_REQUEST_CODE)
      .send(resBadRequest({ message: AUTHORIZATION_TOKEN_IS_REQUIRED }));
  }

  if (req.headers.authorization === PUBLIC_AUTHORIZATION_KEY) {
    return next();
  }
  return res.status(UNAUTHORIZED_ACCESS_CODE).send(resUnauthorizedAccess());
};

export const verifyAuthorizationToken = async (req: Request, res: Response) => {
  try {
    if (!req.headers.authorization) {
      return res
        .status(BAD_REQUEST_CODE)
        .send(resBadRequest({ message: AUTHORIZATION_TOKEN_IS_REQUIRED }));
    }
    const result = verifyJWT(req.headers.authorization);
    if (result.code === DEFAULT_STATUS_CODE_SUCCESS) {
      return result.data;
    } else if (
      result.code === UNAUTHORIZED_ACCESS_CODE &&
      result.message === JWT_EXPIRED_ERROR_NAME
    ) {
      return res.status(result.code).send(result);
    }
    return res.status(DEFAULT_STATUS_CODE_ERROR).send(resUnknownError());
  } catch (e) {
    return res.status(DEFAULT_STATUS_CODE_ERROR).send(resUnknownError({ data: e }));
  }
};

export const authorization: RequestHandler = async (req, res, next) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    if (tokenRes.role_id === 1) {
      return next();
    }
    const apiEndpoint = req.route.path;

    const method = getMethodIdFromRequest(req.method);

    if (!method) {
      return res
        .status(DEFAULT_STATUS_CODE_ERROR)
        .send(resUnauthorizedAccess({ data: notFoundMessage('Http method') }));
    }

    const resultMAP = await MenuApiPermission.findOne({
      where: { http_method: method, api_endpoint: apiEndpoint },
    });

    if (!(resultMAP && resultMAP.dataValues)) {
      return res
        .status(DEFAULT_STATUS_CODE_ERROR)
        .send(resUnauthorizedAccess({ data: notFoundMessage('Role api permission') }));
    }

    const rolePermission = await RolePermission.findOne({
      where: {
        role_id: tokenRes.role_id,
        menu_item_id: resultMAP.dataValues?.menu_item_id,
        is_active: '1',
        deleted: '0',
      },
      include: {
        model: RolePermissionAccess,
        as: 'RPA',
        required: true,
        where: {
          action_id: resultMAP.dataValues?.action_id,
          access: '1',
          deleted: '0',
        },
      },
    });

    if (!(rolePermission && rolePermission.dataValues)) {
      return res.status(DEFAULT_STATUS_CODE_ERROR).send(resUnauthorizedAccess());
    }

    return next();
  } catch (e) {
    return res.status(DEFAULT_STATUS_CODE_ERROR).send(resUnknownError({ data: e }));
  }
};

export const authentication: RequestHandler = async (req, res, next) => {
  const data = await verifyAuthorizationToken(req, res);
  if (!res.headersSent) {
    return next();
  }
};
