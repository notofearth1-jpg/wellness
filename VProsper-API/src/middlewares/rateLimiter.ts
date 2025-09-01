import { Request, Response, NextFunction } from 'express';
import { Op } from 'sequelize';
import IpRequestLog from '../model/ip-request-log.model';
import { generateGUID, getLocalDate, removeBeforeSymbol } from '../utils/shared-functions';
import { API_RATE_LIMIT_REACHED } from '../utils/app-messages';
import { ALLOWED_METHODS, API_RATE_LIMIT, API_VERSION, LOGIN_RATE_LIMIT } from '../config/env.var';
import { SERVICE_METHODS } from '../utils/app-enumeration';

const skipMethod = (url: string, method: string) => {
  if (url.includes('vppsobj')) return true;

  const foundMethod = ALLOWED_METHODS.filter((i) => i.endpoint === url && method === i.type);
  if (foundMethod.length >= 1) return true;
  return false;
};

const rateLimiter = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip;
    const url =
      req.method + ':' + removeBeforeSymbol(req.originalUrl, '?').replace(API_VERSION, '');
    const method = req.method;

    if (skipMethod(url, method)) {
      return next();
    }

    const now = getLocalDate().setHours(0, 0, 0, 0);

    const rateLimit = url === `${SERVICE_METHODS.POST}:login` ? LOGIN_RATE_LIMIT : API_RATE_LIMIT;

    const logEntry = await IpRequestLog.findOne({
      where: {
        ip_address: ip,
        updated_time: { [Op.gte]: now },
        endpoint: url,
      },
    });

    if (logEntry?.dataValues?.request_count) {
      if (logEntry.dataValues.request_count >= rateLimit) {
        return res.status(429).json({ message: API_RATE_LIMIT_REACHED });
      }

      await logEntry.update({ request_count: logEntry.dataValues.request_count + 1 });
    } else {
      const reqObj = {
        endpoint: url,
        ip_address: ip || 'unknown_ip',
        request_count: 1,
        updated_time: getLocalDate(),
      };

      await IpRequestLog.destroy({
        where: {
          ip_address: ip,
          updated_time: { [Op.lt]: now },
          endpoint: url,
        },
      });
      await IpRequestLog.create(reqObj);
    }

    return next();
  } catch (e: any) {
    throw e;
  }
};

export default rateLimiter;
