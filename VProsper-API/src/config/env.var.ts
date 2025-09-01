import path from 'path';
import * as admin from 'firebase-admin';
import { SERVICE_METHODS } from '../utils/app-enumeration';
require('dotenv').config({
  path: path.resolve(
    __dirname,
    process.env.NODE_ENV ? `../../../environment/.env.${process.env.NODE_ENV}` : ''
  ),
});

// HOSTING ENVIRONMENT
export const ENVIRONMENT = process.env.ENVIRONMENT;
export const PORT = Number(process.env.PORT);
export const SECURE_COMMUNICATION = process.env.SECURE_COMMUNICATION === 'true';
export const HOST_URL = process.env.HOST_URL;
export const SSL_KEY_PATH = process.env.SSL_KEY_PATH as string;
export const SSL_CERT_PATH = process.env.SSL_CERT_PATH as string;

// DATABASE
export const DB_HOST = process.env.DB_HOST;
export const DB_PORT = Number(process.env.DB_PORT);
export const DB_NAME = process.env.DB_NAME as string;
export const DB_USERNAME = process.env.DB_USERNAME as string;
export const DB_PASSWORD = process.env.DB_PASSWORD as string;
export const SSL_REQUIRED = process.env.SSL_REQUIRED === 'true';
export const DB_TIMEZONE = process.env.DB_TIMEZONE as string;

// CRYPTO
export const CRYPTO_CIPHER_KEY = process.env.CRYPTO_CIPHER_KEY as string;
export const CRYPTO_CIPHER_IV = process.env.CRYPTO_CIPHER_IV as string;

// RAZOR PAY
export const RP_KEY_ID = process.env.RP_KEY_ID as string;
export const RP_KEY_SECRET = process.env.RP_KEY_SECRET as string;
export const RP_WEBHOOK_SECRET = process.env.RP_WEBHOOK_SECRET as string;
export const RPX_WEBHOOK_SECRET = process.env.RPX_WEBHOOK_SECRET as string;
export const RPX_API_HOST_URL = process.env.RPX_API_HOST_URL as string;
export const RPX_API_ENDPOINT_CONTACT = process.env.RPX_API_ENDPOINT_CONTACT as string;
export const RPX_API_ENDPOINT_FUND_ACCOUNT = process.env.RPX_API_ENDPOINT_FUND_ACCOUNT as string;
export const RPX_API_ENDPOINT_PAYOUT = process.env.RPX_API_ENDPOINT_PAYOUT as string;
export const RPX_CUSTOMER_IDENTIFIER = process.env.RPX_CUSTOMER_IDENTIFIER as string;

// ZOOM
export const ZOOM_SERVER_ACCOUNT_ID = process.env.ZOOM_SERVER_ACCOUNT_ID as string;
export const ZOOM_SERVER_CLIENT_ID = process.env.ZOOM_SERVER_CLIENT_ID as string;
export const ZOOM_SERVER_CLIENT_SECRET = process.env.ZOOM_SERVER_CLIENT_SECRET as string;
export const ZOOM_OAUTH_URL = process.env.ZOOM_OAUTH_URL as string;
export const ZOOM_CREATE_MEETING_URL = process.env.ZOOM_CREATE_MEETING_URL as string;
export const ZOOM_MEETING_API_KEY = process.env.ZOOM_MEETING_API_KEY as string;
export const ZOOM_MEETING_SECRET_KEY = process.env.ZOOM_MEETING_SECRET_KEY as string;

// MAIL
export const MAIL_USER_NAME = process.env.MAIL_USER_NAME as string;
export const MAIL_PASSWORD = process.env.MAIL_PASSWORD as string;
export const MAIL_HOST = process.env.MAIL_HOST as string;
export const MAIL_PORT = Number(process.env.MAIL_PORT);
export const MAIL_SECURE = process.env.MAIL_SECURE === 'true';
export const MAIL_TEMPLATE_PATH = process.env.MAIL_TEMPLATE_PATH || undefined;
export const MAIL_FROM = process.env.MAIL_FROM as string;

// SMS
export const SMS_API_KEY = process.env.SMS_API_KEY as string;
export const SMS_API_TEMPLATE_NAME = process.env.SMS_API_TEMPLATE_NAME as string;
export const SMS_API_ENDPOINT = process.env.SMS_API_ENDPOINT as string;
export const SMS_API_ENDPOINT_REMAINING_BALANCE = process.env
  .SMS_API_ENDPOINT_REMAINING_BALANCE as string;

// FIREBASE
export const FIREBASE_DATABASE_URL = process.env.FIREBASE_DATABASE_URL as string;
const FIREBASE_CONIG_KEY_PATH = process.env.FIREBASE_CONIG_KEY_PATH as string;
if (FIREBASE_CONIG_KEY_PATH) {
  admin.initializeApp({
    credential: admin.credential.cert(require(path.resolve(__dirname, FIREBASE_CONIG_KEY_PATH))),
    databaseURL: FIREBASE_DATABASE_URL, // Replace with your Firebase project URL
  });
}

// DIGITAL OCEAN SPACE
export const DIGITAL_OCEAN_SECRET_KEY = process.env.DIGITAL_OCEAN_SECRET_KEY as string;
export const DIGITAL_OCEAN_ACCESS_KEY = process.env.DIGITAL_OCEAN_ACCESS_KEY as string;
export const DIGITAL_OCEAN_BUCKET_NAME = process.env.DIGITAL_OCEAN_BUCKET_NAME as string;
export const DIGITAL_OCEAN_SPACES = process.env.DIGITAL_OCEAN_SPACES as string;
export const DIGITAL_OCEAN_CDN_SPACES = process.env.DIGITAL_OCEAN_CDN_SPACES as string;
export const DIGITAL_OCEAN_URL_EXPIRY_TIME = Number(process.env.DIGITAL_OCEAN_URL_EXPIRY_TIME);

// AWS S3 SPACE
export const AWS_S3_SECRET_KEY = process.env.AWS_S3_SECRET_KEY as string;
export const AWS_S3_ACCESS_KEY = process.env.AWS_S3_ACCESS_KEY as string;
export const AWS_S3_BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME as string;
export const AWS_S3_REGION = process.env.AWS_S3_REGION as string;
export const AWS_S3_URL_EXPIRY_TIME = Number(process.env.AWS_S3_URL_EXPIRY_TIME);

// APP ENVIRONMENT
export const PUBLIC_AUTHORIZATION_KEY = process.env.PUBLIC_AUTHORIZATION_KEY as string;
export const TOKEN_EXPIRY_HOURS = Number(process.env.TOKEN_EXPIRY_HOURS);
export const REFRESH_TOKE_EXPIRY_HOURS = Number(process.env.REFRESH_TOKE_EXPIRY_HOURS);
export const RANDOM_CODE = Number(process.env.RANDOM_CODE);
export const DEFAULT_PAYMENT_CURRENCY = process.env.DEFAULT_PAYMENT_CURRENCY as string;
export const DEBUG_MODE = process.env.DEBUG_MODE === 'true';
export const DEBUG_MODE_RECIPIENT = process.env.DEBUG_MODE_RECIPIENT as string;
export const TIMEZONE_OFFSET = Number(process.env.TIMEZONE_OFFSET);
export const COMPANY_STATE_ID = Number(process.env.COMPANY_STATE_ID);

// RATE LIMITER
export const API_RATE_LIMIT = Number(process.env.API_RATE_LIMIT);
export const LOGIN_RATE_LIMIT = Number(process.env.LOGIN_RATE_LIMIT);
export const PWA_CUSTOM_HEADER = process.env.PWA_CUSTOM_HEADER as string;
export const ADMIN_CUSTOM_HEADER = process.env.ADMIN_CUSTOM_HEADER as string;
export const API_VERSION = process.env.API_VERSION as string;
export const ALLOWED_METHODS = [
  {
    endpoint: 'upload-image',
    type: SERVICE_METHODS.POST,
  },
  {
    endpoint: 'vppsobj/:fp',
    type: SERVICE_METHODS.GET,
  },
  {
    endpoint: 'remove-image/:fp',
    type: SERVICE_METHODS.DELETE,
  },
  {
    endpoint: 'vppsobj',
    type: SERVICE_METHODS.GET,
  },
  {
    endpoint: 'remove-image',
    type: SERVICE_METHODS.DELETE,
  },
  {
    endpoint: 'app-content',
    type: SERVICE_METHODS.GET,
  },
  {
    endpoint: 'payment-verification',
    type: SERVICE_METHODS.POST,
  },
];

export const WHITELISTED_USER_AGENTS = ['Razorpay-Webhook/v1'];

export const CONTACT_US_URL = process.env.CONTACT_US_URL as string;

// meeting link
export const MEETING_EXPIRY_DAYS = Number(process.env.MEETING_EXPIRY_DAYS);
export const MEETING_EXPIRY_NOTIFICATION_SEND_DAYS = Number(
  process.env.MEETING_EXPIRY_NOTIFICATION_SEND_DAYS
);

// GEOCODING
export const GEOCODING_API_KEY = process.env.GEOCODING_API_KEY as string;
export const GEO_CODING_API_ENDPOINT = process.env.GEO_CODING_API_ENDPOINT as string;

// Private key
export const PRIVATE_KEY = process.env.PRIVATE_KEY
  ? process.env.PRIVATE_KEY.replace(/\\n/gm, '\n')
  : ('' as string);