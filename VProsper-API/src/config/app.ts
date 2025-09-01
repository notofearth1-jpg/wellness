import express, { NextFunction, Request, RequestHandler, Response } from 'express';
import http from 'http';
import https from 'https';
import {
  ADMIN_CUSTOM_HEADER,
  PORT,
  PWA_CUSTOM_HEADER,
  SSL_CERT_PATH,
  SSL_KEY_PATH,
  WHITELISTED_USER_AGENTS,
} from './env.var';
import routes from '../routes/index.route';
import { bodyDecipher } from '../middlewares/req-res-encoder';
import dbConnection from './dbContext';
import cors from 'cors';
import fs, { Dir } from 'fs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET_KEY } from '../utils/app-constants';
import {
  UNAUTHORIZED_ACCESS_CODE,
  UNAUTHORIZED_ACCESS_MESSAGE,
  UNAUTHORIZED_SOURCE_MESSAGE,
} from '../utils/app-messages';
import {
  assignTrainerToBookings,
  runtimeTrainerAssignmentToBookings,
} from '../services/booking.service';
import { startJobScheduler } from '../services/job-scheduler.service';
import path from 'path';
import rateLimiter from '../middlewares/rateLimiter';
import { fetchBadUserAgents } from '../utils/bad-user-agent-list';
var url = require('url');

export default ({ app }: { app: express.Application }) => {
  app.use(express.json());
  app.use(cors());

  app.use(express.static('public'));
  app.use((req, res, next) => {
    const userAgent = req.headers['user-agent'];

    if (userAgent) {
      if (WHITELISTED_USER_AGENTS.includes(userAgent)) {
        return next();
      }
    } else {
      return res.status(403).json({ error: UNAUTHORIZED_SOURCE_MESSAGE });
    }

    const customHeader = req.headers['x-custom-header'];
    const origin = req.headers['origin'];
    const referer = req.headers['referer'];

    if (!origin && !referer) {
      return res.status(403).json({ error: UNAUTHORIZED_SOURCE_MESSAGE });
    }

    if (userAgent) {
      const userAgentArray = fetchBadUserAgents();
      for (const pattern of userAgentArray) {
        if (pattern.test(userAgent)) {
          return res.status(403).json({ message: UNAUTHORIZED_SOURCE_MESSAGE });
        }
      }
    }

    if (
      !customHeader ||
      !(customHeader === PWA_CUSTOM_HEADER || customHeader === ADMIN_CUSTOM_HEADER)
    ) {
      return res.status(403).json({ error: UNAUTHORIZED_SOURCE_MESSAGE });
    }
    return next();
  });

  app.use(
    '/api',
    [
      bodyDecipher,
      rateLimiter,
      // Might need while start sharred array buffer
      // (req: Request, res: Response, next: NextFunction) => {
      //   res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
      //   res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      //   next();
      // },
    ],
    routes()
  );
  startServer(app);
  dbConnection;
  startJobScheduler();
};

const startServer = (app: express.Application) => {
  const port = PORT.toString();

  app.set('port', port);

  let server;

  if (process.env.HTTPS === 'true') {
    const serverOptions = {
      key: fs.readFileSync(path.resolve(__dirname, SSL_KEY_PATH.toString())),
      cert: fs.readFileSync(path.resolve(__dirname, SSL_CERT_PATH.toString())),
    };
    server = https.createServer(serverOptions, app);
  } else {
    server = http.createServer(app);
  }

  server.listen(port);
  const addr = server.address();
  const bind = typeof addr === 'string' ? `pipe  ${addr}` : `port-${port}`;
  console.log(`🛡️   Server listening on ${bind} 🛡️ `);
};

const normalizePort = (val: string) => {
  const port = parseInt(val, 10);
  if (isNaN(port)) {
    return val;
  }
  if (port >= 0) {
    return port;
  }
  return false;
};
