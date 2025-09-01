import {
  MAIL_HOST,
  MAIL_USER_NAME,
  MAIL_PASSWORD,
  MAIL_PORT,
  MAIL_SECURE,
  MAIL_FROM,
  DEBUG_MODE,
  DEBUG_MODE_RECIPIENT,
} from '../config/env.var';
import nodemailer from 'nodemailer';
import { replacePlaceholders } from '../utils/shared-functions';

export default class EmailHelper {
  private _transporter: any;
  private _emailTemplate: any;
  private _contentToReplace: any;
  private _emailTo: any = [];
  private _emailSubject: any;

  constructor() {
    this._transporter = nodemailer.createTransport({
      host: MAIL_HOST,
      port: MAIL_PORT,
      secure: MAIL_SECURE,
      auth: {
        user: MAIL_USER_NAME,
        pass: MAIL_PASSWORD,
      },
    });
  }

  public async prepareEmail(payload: any) {
    this._emailTemplate = payload.emailTemplate;
    this._emailSubject = payload.subject;
    this._contentToReplace = payload.contentToReplace;
    this._emailTo = payload.emailTo;
  }

  public async sendMail() {
    const source = await this._emailTemplate;
    const emailContentTobeReplaced = await this._contentToReplace;
    const processedTemplate = replacePlaceholders(source, emailContentTobeReplaced);

    const htmlToSend = processedTemplate;
    try {
      await this._transporter.sendMail({
        from: MAIL_FROM,
        to: DEBUG_MODE ? DEBUG_MODE_RECIPIENT : this._emailTo,
        subject: this._emailSubject,
        html: htmlToSend,
      });
    } catch (err) {
      throw err;
    }
  }
}
