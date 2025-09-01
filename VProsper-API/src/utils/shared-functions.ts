import {
  COMPANY_STATE_ID,
  CRYPTO_CIPHER_IV,
  CRYPTO_CIPHER_KEY,
  PRIVATE_KEY,
  TIMEZONE_OFFSET,
} from '../config/env.var';
import { TDateDifferenceIn, TResponse } from '../data/types/common/common.type';
import Address from '../model/address.model';
import CprMatrix from '../model/cpr-matrix.model';
import { getSystemConfigurationValueByKey } from '../services/system-configurations.service';
import { ENCRYPTION_DECRYPTION_FAIL, monthNames } from './app-constants';
import { INTERVAL_UNIT_CONFIG_VALUE_DAYS } from './app-constants';
import {
  AGE_RESULT_TYPE,
  DATE_DIFFERENCE_IN,
  DATE_FORMAT,
  HTTP_METHOD,
  INTERVAL_UNIT_CONFIG_VALUE,
  SYSTEM_CONFIGURATION_KEYS,
  TAX_COMPONENT,
  TDateFormat,
} from './app-enumeration';
import {
  BAD_REQUEST_CODE,
  BAD_REQUEST_MESSAGE,
  DEFAULT_STATUS_CODE_ERROR,
  DEFAULT_STATUS_CODE_SUCCESS,
  DEFAULT_STATUS_ERROR,
  DEFAULT_STATUS_SUCCESS,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND_CODE,
  NOT_FOUND_MESSAGE,
  NUMBER_PARSING_ERROR,
  UNAUTHORIZED_ACCESS_CODE,
  UNAUTHORIZED_ACCESS_MESSAGE,
  UNKNOWN_ERROR_TRY_AGAIN,
  UNPROCESSABLE_ENTITY_CODE,
  notFoundMessage,
} from './app-messages';
const CryptoJS = require('crypto-js');
const crypto = require('crypto');

export const parseData = (data: Object) => {
  try {
    var info = JSON.stringify(data);
    if (String(info) === '{}') {
      info = String(data);
    }
    return info;
  } catch {
    return String(data);
  }
};

export const resSuccess: TResponse = (payload) => {
  return {
    code: payload?.code || DEFAULT_STATUS_CODE_SUCCESS,
    status: payload?.status || DEFAULT_STATUS_SUCCESS,
    message: payload?.message || DEFAULT_STATUS_SUCCESS,
    data: payload?.data || null,
  };
};

export const resError: TResponse = (payload) => {
  return {
    code: payload?.code || DEFAULT_STATUS_CODE_ERROR,
    status: payload?.status || DEFAULT_STATUS_ERROR,
    message: payload?.message || UNKNOWN_ERROR_TRY_AGAIN,
    data: payload?.data || null,
  };
};

export const resUnauthorizedAccess: TResponse = (payload) => {
  return {
    code: payload?.code || UNAUTHORIZED_ACCESS_CODE,
    status: payload?.status || DEFAULT_STATUS_ERROR,
    message: payload?.message || UNAUTHORIZED_ACCESS_MESSAGE,
    data: payload?.data || null,
  };
};

export const resUnknownError: TResponse = (payload) => {
  return {
    code: payload?.code || DEFAULT_STATUS_CODE_ERROR,
    status: payload?.status || DEFAULT_STATUS_ERROR,
    message: payload?.message || UNKNOWN_ERROR_TRY_AGAIN,
    data: payload?.data || null,
  };
};

export const resBadRequest: TResponse = (payload) => {
  return {
    code: payload?.code || BAD_REQUEST_CODE,
    status: payload?.status || DEFAULT_STATUS_ERROR,
    message: payload?.message || BAD_REQUEST_MESSAGE,
    data: payload?.data || null,
  };
};

export const resNotFound: TResponse = (payload) => {
  return {
    code: payload?.code || NOT_FOUND_CODE,
    status: payload?.status || DEFAULT_STATUS_ERROR,
    message: payload?.message || NOT_FOUND_MESSAGE,
    data: payload?.data || null,
  };
};

export const getLocalDate = () => {
  return new Date();
};

export const getLocalDateFromScheduleDateString = (scheduleDate: string, scheduleTime: string) => {
  const istDateParts = scheduleDate.split('-');
  const istTimeParts = scheduleTime.split(':');
  const year = parseInt(istDateParts[0]);
  const month = parseInt(istDateParts[1]) - 1;
  const day = parseInt(istDateParts[2]);
  const hours = parseInt(istTimeParts[0]);
  const minutes = parseInt(istTimeParts[1]);
  const seconds = parseInt(istTimeParts[2]);
  const utcDate = new Date(Date.UTC(year, month, day, hours, minutes, seconds));
  return new Date(utcDate.getTime() + TIMEZONE_OFFSET * 60000);
};

export const getLogSaveDateFormat = (date: Date) => {
  return {
    date: `${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${date
      .getDate()
      .toString()
      .padStart(2, '0')}`,
    time: `${date.getHours()}00`,
  };
};

export const generateRandomString = (length: number) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
};

export const generateRandomStringFromCharacters = (characters: string, length: number) => {
  const charactersLength = characters.length;
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
};

export const generateRandomNumber = (digits: number) => {
  if (typeof digits !== 'number' || digits < 1) {
    throw new Error('Number of digits must be a positive integer greater than 0.');
  }

  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;

  return Math.floor(min + Math.random() * (max - min + 1)).toString();
};

// Function to generate a Unix Timestamp
export const generateUnixTimestampUsingTimespan = (offsetSpanInSeconds: number): number => {
  const currentTime = getLocalDate().getTime();
  const offsetMilliseconds = offsetSpanInSeconds * 1000;
  return Math.floor((currentTime + offsetMilliseconds) / 1000);
};

export const prepareMessageFromParams = (message: string, params: [string, string][]) => {
  let resultMessage = message;
  for (const [key, value] of params) {
    resultMessage = resultMessage.replace(new RegExp('<<' + key + '>>', 'g'), value);
  }
  return resultMessage;
};

export const validateDateString = (dateString: string) => {
  try {
    // Validation for DD/MM/YYYY date
    var dateParts = dateString.split('/');

    // Check if the input has three parts (day, month, and year)
    if (dateParts.length !== 3) {
      return false;
    }

    var day = parseInt(dateParts[0], 10);
    var month = parseInt(dateParts[1], 10) - 1; // Months are zero-indexed in JavaScript
    var year = parseInt(dateParts[2], 10);

    var inputDate = new Date(year, month, day);

    // Check if the parsed date components match the input and are valid
    return (
      inputDate.getDate() === day &&
      inputDate.getMonth() === month &&
      inputDate.getFullYear() === year
    );
  } catch (e) {
    throw e;
  }
};

export const getDbFormattedDate = (date: Date = getLocalDate()) => {
  try {
    const day = ('0' + date.getDate()).slice(-2);
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();

    return `${year}-${month}-${day}`;
  } catch (e) {
    throw e;
  }
};

export const getMethodIdFromRequest = (method: string) => {
  try {
    switch (method) {
      case 'GET':
        return HTTP_METHOD.Get;
      case 'POST':
        return HTTP_METHOD.Post;
      case 'PUT':
        return HTTP_METHOD.Put;
      case 'DELETE':
        return HTTP_METHOD.Delete;
      default:
        return null;
    }
  } catch (e) {
    throw e;
  }
};

export const checkValidPastMonthYear = (month: number, year: number) => {
  if (month < 1 || month > 12) {
    return false;
  }

  // Check month and year forms a valid date
  const date = new Date(year, month - 1, 1);
  if (isNaN(date.getTime())) {
    return false;
  }

  const currentDate = getLocalDate();
  if (year < currentDate.getFullYear()) {
    return false;
  } else if (year == currentDate.getFullYear() && month < currentDate.getMonth() + 1) {
    return false;
  }

  return true;
};

export const getDaysPassedFromDate = (date: Date) => {
  const startMilliseconds = date.getTime();
  const endMilliseconds = new Date().getTime();
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  const differenceMilliseconds = Math.abs(endMilliseconds - startMilliseconds);
  return Math.floor(differenceMilliseconds / millisecondsPerDay);
};

export const findSecondsDifferenceFromCurrentDate = (date: Date) => {
  return Math.floor((date.getTime() - getLocalDate().getTime()) / 1000);
};

export const formatDbDateStringToDateTime = (dbDate: string) => {
  const [year, month, day] = dbDate.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const formatReqDateStringToDateTime = (reqDate: string) => {
  const [day, month, year] = reqDate.split('/').map(Number);
  return new Date(year, month - 1, day);
};

export const formatReqDateStringToDbDate = (reqDate: string) => {
  const [day, month, year] = reqDate.split('/').map(Number);
  return `${year}-${('0' + month).slice(-2)}-${('0' + day).slice(-2)}`;
};

export const fnDateDifference = (fromDate: Date, toDate: Date, differenceIn: TDateDifferenceIn) => {
  const timeDifference = Math.abs(toDate.getTime() - fromDate.getTime());
  switch (differenceIn) {
    case DATE_DIFFERENCE_IN.Days:
      return Math.floor(timeDifference / (1000 * 60 * 60 * 24));
    case DATE_DIFFERENCE_IN.Hours:
      return Math.floor(timeDifference / (1000 * 60 * 60));
    case DATE_DIFFERENCE_IN.Minutes:
      return Math.floor(timeDifference / (1000 * 60));
    default:
      return Math.floor(timeDifference / (1000 * 60 * 60 * 24));
  }
};

export const generateGUID = () => {
  const str = generateRandomString(32);
  const GUID =
    str.substring(0, 8) +
    '-' +
    str.substring(8, 12) +
    '-' +
    str.substring(12, 16) +
    '-' +
    str.substring(16, 20) +
    '-' +
    str.substring(20, 32);
  return GUID;
};

export const calculateAge = (inceptionDate: Date, ageResultType: AGE_RESULT_TYPE) => {
  const currentDate = getLocalDate();
  let age;

  switch (ageResultType) {
    case AGE_RESULT_TYPE.Minutes:
      age = (currentDate.getTime() - inceptionDate.getTime()) / (1000 * 60);
      break;
    case AGE_RESULT_TYPE.Hours:
      age = (currentDate.getTime() - inceptionDate.getTime()) / (1000 * 60 * 60);
      break;
    case AGE_RESULT_TYPE.Days:
      age = (currentDate.getTime() - inceptionDate.getTime()) / (1000 * 60 * 60 * 24);
      break;
    case AGE_RESULT_TYPE.Months:
      age =
        (currentDate.getFullYear() - inceptionDate.getFullYear()) * 12 +
        currentDate.getMonth() -
        inceptionDate.getMonth();
      break;
    case AGE_RESULT_TYPE.Years:
      age = currentDate.getFullYear() - inceptionDate.getFullYear();
      const currentMonth = currentDate.getMonth();
      const inceptionMonth = inceptionDate.getMonth();
      if (
        currentMonth < inceptionMonth ||
        (currentMonth === inceptionMonth && currentDate.getDate() < inceptionDate.getDate())
      ) {
        age--;
      }
      break;
    default:
      return 0;
  }

  return age;
};

export const convertTo24HoursFormat = (timeStr: string) => {
  const [time, period] = timeStr.split(' ');
  let [hours, minutes] = time.split(':').map(Number);

  if (period === 'PM' && hours < 12) {
    hours += 12;
  } else if (period === 'AM' && hours === 12) {
    hours = 0;
  }

  const time24Hours = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2);

  return time24Hours;
};

export const convertTo12HoursFormat = (time24Str: string) => {
  let [hours, minutes, seconds] = time24Str.split(':').map(Number);

  let period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;

  return `${('0' + hours).slice(-2)}:${('0' + minutes).slice(-2)} ${period}`;
};

export const addMinutesTo24HrsStringTime = (time: string, minutesToAdd: number) => {
  const [hours, minutes] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + minutesToAdd;
  const newHours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
  const newMinutes = String(totalMinutes % 60).padStart(2, '0');
  return `${newHours}:${newMinutes}`;
};

export const encryptData = (text: string) => {
  try {
    const encryptedText = CryptoJS.AES.encrypt(text, CRYPTO_CIPHER_KEY, {
      iv: CryptoJS.enc.Hex.parse(CRYPTO_CIPHER_IV),
      padding: CryptoJS.pad.Pkcs7,
      mode: CryptoJS.mode.CBC,
    }).toString();
    return CryptoJS.enc.Hex.stringify(CryptoJS.enc.Utf8.parse(encryptedText));
  } catch (e) {
    return null;
  }
};

export const decryptData = (text: string) => {
  try {
    const descryptedText = CryptoJS.AES.decrypt(
      CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Hex.parse(text)),
      CRYPTO_CIPHER_KEY,
      {
        iv: CryptoJS.enc.Hex.parse(CRYPTO_CIPHER_IV),
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC,
      }
    ).toString(CryptoJS.enc.Utf8);
    return descryptedText;
  } catch (e) {
    return null;
  }
};

export const clientEncryptData = async (
  text: string,
  secreteKey: string | string[] | undefined
) => {
  try {
    const secretKey = await CprMatrix.findOne({
      where: { sec_key: secreteKey },
    });

    if (!secretKey?.dataValues) {
      return resError({
        message: INTERNAL_SERVER_ERROR,
        code: UNPROCESSABLE_ENTITY_CODE,
        data: ENCRYPTION_DECRYPTION_FAIL,
      });
    }

    const encryptedText = CryptoJS.AES.encrypt(text, secretKey.dataValues.cc_key, {
      iv: CryptoJS.enc.Hex.parse(secretKey.dataValues.cc_iv),
      padding: CryptoJS.pad.Pkcs7,
      mode: CryptoJS.mode.CBC,
    }).toString();

    return resSuccess({ data: CryptoJS.enc.Hex.stringify(CryptoJS.enc.Utf8.parse(encryptedText)) });
  } catch (e) {
    throw e;
  }
};

export const clientDecryptData = async (
  text: string,
  secreteKey: string | string[] | undefined
) => {
  try {
    const secretKey = await CprMatrix.findOne({
      where: { sec_key: secreteKey },
    });

    if (!secretKey?.dataValues) {
      return resError({
        message: INTERNAL_SERVER_ERROR,
        code: UNPROCESSABLE_ENTITY_CODE,
        data: ENCRYPTION_DECRYPTION_FAIL,
      });
    }

    const descryptedText = await CryptoJS.AES.decrypt(
      CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Hex.parse(text)),
      secretKey.dataValues.cc_key,
      {
        iv: CryptoJS.enc.Hex.parse(secretKey.dataValues.cc_iv),
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC,
      }
    ).toString(CryptoJS.enc.Utf8);

    if (!descryptedText) {
      return resError({
        message: INTERNAL_SERVER_ERROR,
        code: UNPROCESSABLE_ENTITY_CODE,
        data: ENCRYPTION_DECRYPTION_FAIL,
      });
    }

    return resSuccess({ data: descryptedText });
  } catch (e) {
    throw e;
  }
};

export const decryptAsymmetricCryptoText = (encryptedData: string) => {
  try {
    const buffer = Buffer.from(encryptedData, 'base64');
    const decrypted = crypto.privateDecrypt(
      {
        key: PRIVATE_KEY,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      buffer
    );

    return decrypted.toString('utf-8');
  } catch (e) {
    return null;
  }
};

export const calculateExpiry = (sourceDate: Date, expireInDays: number): Date => {
  let expiryDate: Date;

  expiryDate = new Date(sourceDate.getTime() + expireInDays * 24 * 60 * 60 * 1000);

  return expiryDate;
};

export const parseInteger = (input: any) => {
  if (isNaN(input) || !input) {
    return null;
  }

  if (!isNaN(parseInt(input))) {
    return financial(Number(input));
  }

  if (!isNaN(input)) {
    return input;
  }

  return null;
};

export function replacePlaceholders(template: any, replacements: { [key: string]: string }): any {
  let result = JSON.stringify(template);
  for (const key in replacements) {
    if (replacements.hasOwnProperty(key)) {
      const regex = new RegExp('{{' + key + '}}', 'g');
      result = result.replace(regex, replacements[key]);
    }
  }
  return JSON.parse(result);
}

export const getDaysDifferenceFromToday = (inputDate: Date | null): number | undefined => {
  if (!inputDate) {
    return;
  }

  const today = getLocalDate();
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Get the date part of the inputDate
  const inputDatePart = new Date(
    inputDate.getFullYear(),
    inputDate.getMonth(),
    inputDate.getDate()
  );

  // Calculate the difference in milliseconds between the two dates
  const differenceInMs = inputDatePart.getTime() - currentDate.getTime();

  // Convert the difference to days
  const differenceInDays = Math.floor(differenceInMs / (1000 * 3600 * 24));

  return differenceInDays;
};

export const formatTimeWithOffset = (time: Date) => {
  const offset = time.getTimezoneOffset(); // in minutes
  const offsetHours = Math.floor(Math.abs(offset) / 60);
  const offsetMinutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '-' : '+';
  const offsetString = `${sign}${offsetHours}:${offsetMinutes.toString().padStart(2, '0')}`;

  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');

  return `${hours}:${minutes}:${seconds}${offsetString}`;
};

export const calculateTimeDifference = (
  currentTime: string,
  targetTime: string
): { hours: number; minutes: number } => {
  const [currentHours, currentMinutes] = currentTime.split(':').map(Number);
  const [targetHours, targetMinutes] = targetTime.split(':').map(Number);

  const totalCurrentMinutes = currentHours * 60 + currentMinutes - TIMEZONE_OFFSET;
  const totalTargetMinutes = targetHours * 60 + targetMinutes;

  let diffInMinutes = totalTargetMinutes - totalCurrentMinutes;

  const hours = Math.floor(diffInMinutes / 60);
  const minutes = diffInMinutes % 60;

  return { hours, minutes };
};

export const getFirstAndLastDayOfMonthUTC = () => {
  const now = getLocalDate();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();

  const firstDay = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const lastDay = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0));
  lastDay.setUTCSeconds(lastDay.getUTCSeconds() - 1);

  return { firstDay, lastDay };
};

interface ICalcPaymentAmount {
  cost: number;
  discount_cost?: number | null;
  user_id: number;
}

export const getPaymentSummary = async ({ cost, discount_cost, user_id }: ICalcPaymentAmount) => {
  let tcPercentage = 0;
  const transactionChargeApplicableConfig = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.PaymentTransactionChargeApplicable
  );

  if (!(transactionChargeApplicableConfig && transactionChargeApplicableConfig.dataValues)) {
    return resNotFound({ message: notFoundMessage('Transaction charge applicable config') });
  }

  if (transactionChargeApplicableConfig.dataValues.config_value === '1') {
    const transactionChargeConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.PaymentTransactionCharge
    );

    if (!(transactionChargeConfig && transactionChargeConfig.dataValues)) {
      return resNotFound({ message: notFoundMessage('Transaction charge config') });
    }

    tcPercentage = Number(transactionChargeConfig.dataValues.config_value);
  }

  const discountCost = discount_cost ? financial(Number(discount_cost)) : discount_cost;
  cost = financial(Number(cost));
  const saleCost = discountCost || cost;
  const resGstRate = await getGstRateAmount(user_id, saleCost);
  if (resGstRate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
    return resGstRate;
  }
  const { cgstRate, sgstRate, igstRate, cgstAmount, sgstAmount, igstAmount } = resGstRate.data;

  const taxAmount = (cgstAmount || 0) + (sgstAmount || 0) + (igstAmount || 0);
  const tcAmount = tcPercentage ? financial(((saleCost + taxAmount) * tcPercentage) / 100) : 0;
  const totalAmount = financial(saleCost + taxAmount + tcAmount);

  const taxComponentList = [
    cgstRate
      ? {
          tax_component: TAX_COMPONENT.CGST,
          tax_rate: cgstRate,
          tax_amount: cgstAmount,
        }
      : null,
    sgstRate
      ? {
          tax_component: TAX_COMPONENT.SGST,
          tax_rate: sgstRate,
          tax_amount: sgstAmount,
        }
      : null,
    igstRate
      ? {
          tax_component: TAX_COMPONENT.IGST,
          tax_rate: igstRate,
          tax_amount: igstAmount,
        }
      : null,
  ].filter((obj) => obj !== null);

  return resSuccess({
    data: {
      cost,
      discount_cost: discountCost,
      transaction_charge: tcAmount,
      tax: taxAmount,
      sale_cost: saleCost,
      total_amount: totalAmount,
      tax_component_list: taxComponentList,
    },
  });
};

export const getGstRateAmount = async (userId: number, amount: number, addressId?: number) => {
  try {
    const userAddress = await Address.findOne({
      where: addressId ? { id: addressId } : { app_user_id: userId, deleted: '0', is_default: '1' },
    });

    if (!(userAddress && userAddress.dataValues)) {
      return resNotFound({ message: notFoundMessage('Address') });
    }

    let cgstRate = null,
      sgstRate = null,
      igstRate = null,
      cgstAmount = null,
      sgstAmount = null,
      igstAmount = null;
    if (userAddress.dataValues.state_id === COMPANY_STATE_ID) {
      const cgstTaxConfig = await getSystemConfigurationValueByKey(SYSTEM_CONFIGURATION_KEYS.Cgst);

      if (!(cgstTaxConfig && cgstTaxConfig.dataValues)) {
        return resNotFound({ message: notFoundMessage('CGST tax config') });
      }
      cgstRate = Number(cgstTaxConfig.dataValues.config_value);
      cgstAmount = financial((amount * cgstRate) / 100);

      const sgstTaxConfig = await getSystemConfigurationValueByKey(SYSTEM_CONFIGURATION_KEYS.Sgst);

      if (!(sgstTaxConfig && sgstTaxConfig.dataValues)) {
        return resNotFound({ message: notFoundMessage('SGST tax config') });
      }
      sgstRate = Number(sgstTaxConfig.dataValues.config_value);
      sgstAmount = financial((amount * sgstRate) / 100);
    } else {
      const igstTaxConfig = await getSystemConfigurationValueByKey(SYSTEM_CONFIGURATION_KEYS.Igst);

      if (!(igstTaxConfig && igstTaxConfig.dataValues)) {
        return resNotFound({ message: notFoundMessage('IGST tax config') });
      }
      igstRate = Number(igstTaxConfig.dataValues.config_value);
      igstAmount = financial((amount * igstRate) / 100);
    }

    return resSuccess({
      data: {
        cgstRate,
        sgstRate,
        igstRate,
        cgstAmount,
        sgstAmount,
        igstAmount,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const financial = (value: any) => {
  const num = parseFloat(value);
  if (isNaN(num)) {
    throw new TypeError(NUMBER_PARSING_ERROR);
  }
  return parseFloat(num.toFixed(2));
};

export function removeBeforeSymbol(input: string, character: string): string {
  const index = input.indexOf(character);
  if (index === -1) {
    return input;
  }
  return input.substring(0, index);
}

export function generateImagePaths(filePath: string): {
  original: string;
  thumbnail: string;
} {
  // Extract directory, file name, and extension
  const pathSegments = filePath.split('/');
  const fileName = pathSegments.pop() || ''; // Extract file name
  const directoryPath = pathSegments.join('/'); // Extract directory path

  // Determine if the file is thumbnail or original
  const isThumbnail = fileName.startsWith('thumb-');
  const fileNameWithoutPrefix = isThumbnail ? fileName.replace('thumb-', '') : fileName;

  // Original file path
  const originalFilePath = isThumbnail ? `${directoryPath}/${fileNameWithoutPrefix}` : filePath;

  // Thumbnail file path
  const thumbnailFileName = `thumb-${fileNameWithoutPrefix}`;
  const thumbnailFilePath = isThumbnail ? filePath : `${directoryPath}/${thumbnailFileName}`;

  return {
    original: originalFilePath,
    thumbnail: thumbnailFilePath,
  };
}

export const dateFormat = (
  date: Date | undefined | null,
  format: TDateFormat = DATE_FORMAT['DD-Mon-YYYY']
) => {
  if (!date) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  switch (format) {
    case DATE_FORMAT['DD-MM-YYYY']:
      return `${day}-${month}-${year}`;
    case DATE_FORMAT['MM-DD-YYYY']:
      return `${month}-${day}-${year}`;
    case DATE_FORMAT['DD-Mon-YYYY']:
      return `${day}-${monthNames[date.getMonth()]}-${year}`;
    case DATE_FORMAT['YYYY-MM-DD']:
      return `${year}-${month}-${day}`;
  }
};

export function convertToReadableTime(
  timeStr: Date | undefined | null,
  includeSeconds: boolean = true,
  use24HourFormat: boolean = true
): string {
  if (!timeStr) return '';
  const timeString = timeStr.toString();

  const [timePart, offsetPart] = timeString.split('+');

  let [hours, minutes, seconds] = timePart.split(':').map(Number);
  const [offsetHours, offsetMinutes] = offsetPart.split(':').map(Number);

  hours -= offsetHours;
  minutes -= offsetMinutes;

  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }

  if (hours < 0) {
    hours += 24;
  }

  let period = '';
  if (!use24HourFormat) {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12; // Convert 0 to 12 for 12-hour format
  }
  const formattedHours = hours.toString().padStart(2, '0');
  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formattedSeconds = seconds.toString().padStart(2, '0');

  let readableTime = `${formattedHours}:${formattedMinutes}`;
  if (includeSeconds) {
    readableTime += `:${formattedSeconds}`;
  }

  if (period) {
    readableTime += ` ${period}`;
  }
  return readableTime;
}
export const calculateServiceDurationDays = (duration: number, intervalUnitType: string) => {
  let durationInDays;
  switch (intervalUnitType) {
    case INTERVAL_UNIT_CONFIG_VALUE.Hours:
      durationInDays = 1;
      break;
    case INTERVAL_UNIT_CONFIG_VALUE.Days:
      durationInDays = duration;
      break;
    case INTERVAL_UNIT_CONFIG_VALUE.Weeks:
      durationInDays = duration * INTERVAL_UNIT_CONFIG_VALUE_DAYS[INTERVAL_UNIT_CONFIG_VALUE.Weeks];
      break;
    case INTERVAL_UNIT_CONFIG_VALUE.Months:
      durationInDays =
        duration * INTERVAL_UNIT_CONFIG_VALUE_DAYS[INTERVAL_UNIT_CONFIG_VALUE.Months];
      break;
    default:
      durationInDays = duration;
      break;
  }
  return durationInDays;
};

export const replaceStringEnd = (str: string) => {
  return str.replace(/\n/g, '<br>');
};

export const generateId = (type: string, id: string, padLength: number): string => {
  const paddedId = id.padStart(padLength, '0');
  const result = `${type}${paddedId}`;

  return result;
};

export const sanitizeSearchText = (text: string) => {
  return text.replace(/\\/g, '\\\\').replace(/_/g, '\\_').replace(/%/g, '\\%');
};
