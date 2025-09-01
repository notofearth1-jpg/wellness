import { LOG_FOLDER_LOCATION } from '../utils/app-enumeration';
import { getLocalDate, getLogSaveDateFormat, parseData } from '../utils/shared-functions';
import fs from 'fs';
// import { IServerLog } from "../data/interfaces/logs/log.interface";

export const saveInternalErrorLogs = (log: { error: any; fn: string }) => {
  try {
    const { error, fn } = log;

    const logInfo =
      ['Error Time: ' + getLocalDate(), 'Function: ' + fn, 'Error: ' + JSON.stringify(error)].join(
        ' | '
      ) + '\n';

    const saveDate = getLogSaveDateFormat(getLocalDate());
    if (!fs.existsSync(`./logs/internal-error-logs/${saveDate.date}`)) {
      fs.mkdirSync(`./logs/internal-error-logs/${saveDate.date}`);
    }

    fs.writeFile(
      `./logs/internal-error-logs/${saveDate.date}/${saveDate.time}.log`,
      logInfo,
      { flag: 'a' },
      (err) => { }
    );
  } catch (e) { }
};

export const saveServerLogs = (log: any) => {
  try {
    const { requestTime, url, action, body, responseTime, response } = log;
    let logInfo = [
      'Request Time: ' + requestTime,
      'URL: ' + url,
      'Action: ' + action,
      'Body: ' + (body && Object.keys(body).length !== 0 ? parseData(body) : ''),
    ].join(' | ');

    logInfo += responseTime ? ' | Response Time: ' + responseTime : '';
    logInfo += response
      ? ' | Respons: ' + (response && Object.keys(response).length !== 0 ? parseData(response) : '')
      : '';
    logInfo += '\n';

    const saveDate = getLogSaveDateFormat(requestTime);
    if (!fs.existsSync(`./logs/server-logs/${saveDate.date}`)) {
      fs.mkdirSync(`./logs/server-logs/${saveDate.date}`, { recursive: true });
    }

    fs.writeFile(
      `./logs/server-logs/${saveDate.date}/${saveDate.time}.log`,
      logInfo,
      { flag: 'a' },
      (err) => { }
    );
  } catch (e) { }
};

interface IServerOtpMailLog {
  requestTime: Date;
  url: string;
  responseTime: Date;
  response: any;
  configValue?: string;
}

export const saveServerLowBalanceMailLog = (log: IServerOtpMailLog) => {
  try {
    const { requestTime, url, responseTime, response, configValue } = log;
    let logInfo = ['Request Time: ' + requestTime, 'URL: ' + url].join(' | ');

    logInfo += responseTime ? ' | Response Time: ' + responseTime : '';
    logInfo += configValue ? ' | Config Value: ' + configValue : '';
    logInfo += response
      ? ' | Response: ' +
      (response && Object.keys(response).length !== 0 ? parseData(response) : '')
      : '';
    logInfo += '\n';

    const saveDate = getLogSaveDateFormat(requestTime);
    const logFolderPath = './logs/low-balance-email';
    const logFilePath = `${logFolderPath}/${saveDate.date}.log`;

    if (!fs.existsSync(logFolderPath)) {
      fs.mkdirSync(logFolderPath, { recursive: true });
    }

    fs.writeFile(logFilePath, logInfo, { flag: 'a' }, (err) => {
      if (err) {
      }
    });
  } catch (e) { }
};

export const saveAssignTrainerJobSchduleLogs = (log: {
  start_time: Date;
  end_time: Date;
  total_bookings: number[];
  process_id?: string;
  response: any;
  action: string;
}) => {
  try {
    const {
      start_time: startTime,
      end_time: endTime,
      total_bookings: totalBookings,
      process_id: processId,
      action,
      response,
    } = log;
    let logInfo = [
      'Start Time: ' + startTime,
      'End Time: ' + endTime,
      'Booking Allotment Process ID: ' + processId,
      'Action: ' + action,
      'Total Bookings: ' + totalBookings.join(','),
    ].join(' | ');

    logInfo += response
      ? ' | Response: ' +
      (response && Object.keys(response).length !== 0 ? parseData(response) : '')
      : '';
    logInfo += '\n';

    const saveDate = getLogSaveDateFormat(startTime);
    if (!fs.existsSync(`./logs/${LOG_FOLDER_LOCATION.TrainerAssignment}`)) {
      fs.mkdirSync(`./logs/${LOG_FOLDER_LOCATION.TrainerAssignment}`, {
        recursive: true,
      });
    }

    fs.writeFile(
      `./logs/${LOG_FOLDER_LOCATION.TrainerAssignment}/${saveDate.date}.log`,
      logInfo,
      { flag: 'a' },
      (err) => { }
    );
  } catch (e) { }
};

export const saveRazorpayXLogs = (log: {
  start_time: Date;
  end_time: Date;
  url: String;
  payload: Object;
  response: any;
}) => {
  try {
    const { start_time: startTime, end_time: endTime, url, payload, response } = log;
    let logInfo = [
      'Start Time: ' + startTime,
      'End Time: ' + endTime,
      'Url: ' + url,
      'Payload ' + parseData(payload),
    ].join(' | ');

    logInfo += response
      ? ' | Response: ' +
      (response && Object.keys(response).length !== 0 ? parseData(response) : '')
      : '';
    logInfo += '\n';

    const saveDate = getLogSaveDateFormat(startTime);
    if (!fs.existsSync(`./logs/${LOG_FOLDER_LOCATION.RazorpayX}`)) {
      fs.mkdirSync(`./logs/${LOG_FOLDER_LOCATION.RazorpayX}`, {
        recursive: true,
      });
    }

    fs.writeFile(
      `./logs/${LOG_FOLDER_LOCATION.RazorpayX}/${saveDate.date}.log`,
      logInfo,
      { flag: 'a' },
      (err) => { }
    );
  } catch (e) { }
};


export const zoomSignatureLogs = (log: {
  start_time: Date;
  end_time: Date;
  payload: Object;
  response: any;
}) => {
  try {
    const { start_time: startTime, end_time: endTime, payload, response } = log;
    let logInfo = [
      'Start Time: ' + startTime,
      'End Time: ' + endTime,
      'Payload ' + parseData(payload),
    ].join(' | ');

    logInfo += response
      ? ' | Response: ' +
      (response && Object.keys(response).length !== 0 ? parseData(response) : '')
      : '';
    logInfo += '\n';

    const saveDate = getLogSaveDateFormat(startTime);
    if (!fs.existsSync(`./logs/${LOG_FOLDER_LOCATION.ZoomSignature}`)) {
      fs.mkdirSync(`./logs/${LOG_FOLDER_LOCATION.ZoomSignature}`, {
        recursive: true,
      });
    }

    fs.writeFile(
      `./logs/${LOG_FOLDER_LOCATION.ZoomSignature}/${saveDate.date}.log`,
      logInfo,
      { flag: 'a' },
      (err) => { }
    );
  } catch (e) { }
};