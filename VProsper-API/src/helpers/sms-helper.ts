import axios from 'axios';
import { generateRandomNumber, getMethodIdFromRequest } from '../utils/shared-functions';
import {
  DEBUG_MODE,
  RANDOM_CODE,
  SMS_API_ENDPOINT,
  SMS_API_KEY,
  SMS_API_TEMPLATE_NAME,
} from '../config/env.var';
import AppUser from '../model/app-user.model';
import { DEBUG_MODE_OTP } from '../utils/app-constants';

export const sendTwoFactorOtp = async (phone_number: string, otp: string) => {
  const otpResponse = await axios.request({
    method: 'GET',
    url:
      SMS_API_ENDPOINT +
      SMS_API_KEY +
      '/SMS/' +
      phone_number +
      '/' +
      otp +
      '/' +
      SMS_API_TEMPLATE_NAME,
  });
  return otpResponse;
};

export const verifyTwoFactorOtp = async (phone_number: string, otp: string) => {
  const otpResponse = await axios.request({
    method: 'GET',
    url: SMS_API_ENDPOINT + SMS_API_KEY + '/SMS/VERIFY3/' + phone_number + '/' + otp,
  });
  return otpResponse;
};

export const sendAndUpdateOTP = async (userId: number, phone_number: string) => {
  const otp = DEBUG_MODE ? DEBUG_MODE_OTP : generateRandomNumber(RANDOM_CODE);

  await AppUser.update(
    {
      one_time_pass: otp,
      resend_otp_count: 0,
      otp_rejection_count: 0,
    },
    { where: { id: userId } }
  );

  if (!DEBUG_MODE) await sendTwoFactorOtp(phone_number, otp);
};
