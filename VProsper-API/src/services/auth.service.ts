import { clientEncryptData } from './../utils/shared-functions';
import { Request } from 'express';
import bcrypt from 'bcrypt';
import { createUserJWT, jwtTokenRes, verifyJWT } from '../helpers/jwt.helper';
import {
  DEBUG_MODE_OTP,
  JWT_EXPIRED_ERROR_NAME,
  MAX_OTP_REJECTION_COUNT,
  MAX_RESEND_OTP_COUNT,
  PASSORD_SOLT,
  USER_STATUS,
  USER_STATUS_LABEL,
  USER_TYPE_LABEL,
} from '../utils/app-constants';
import { STATIC_ROLE, USER_TYPE } from '../utils/app-enumeration';
import {
  ALT_OTP_VALIDATED,
  DEFAULT_STATUS_CODE_SUCCESS,
  FORBIDDEN_CODE,
  INACTIVE_USER,
  INVALID_OTP,
  INVALID_USERNAME_PASSWORD,
  NOT_FOUND,
  notFoundMessage,
  OTP_EXPIRED,
  OTP_RESEND_MAX_LIMIT_EXCCEDED,
  OTP_SEND_SUCCESS,
  OTP_VALIDATED,
  PASSWORD_REQUIRED,
  PASSWORD_UPDATED_SUCCESS,
  RequireMessage,
  UNAUTHORIZED_ACCESS_CODE,
  USER_NOT_FOUND,
  USER_NOT_FOUND_WITH_REFRESH_TOKEN,
} from '../utils/app-messages';
import {
  generateRandomNumber,
  generateUnixTimestampUsingTimespan,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  resUnknownError,
} from '../utils/shared-functions';

import {
  DEBUG_MODE,
  RANDOM_CODE,
  REFRESH_TOKE_EXPIRY_HOURS,
  TOKEN_EXPIRY_HOURS,
} from '../config/env.var';
import AppUser from '../model/app-user.model';
import UserApplicationAccessState from '../model/user-application-access-state';
import app from '../config/app';
import UserInformation from '../model/user-information.model';
import { Op, Sequelize } from 'sequelize';
import AppMedia, { EntityType } from '../model/app-media.model';
import { sendTwoFactorOtp, verifyTwoFactorOtp } from '../helpers/sms-helper';
import { sendAdminLoginOTPEmail } from './email-notification.service';
import CprMatrix from '../model/cpr-matrix.model';

export const authenticateSystemUser = async (req: Request, isAdmin: boolean = false) => {
  try {
    const { username, password } = req.body;
    //Please verify which interface was accessed by this user.
    const userAccessState = await UserApplicationAccessState.findOne({
      where: { user_name: username },
    });

    /* If the user is not found, there's no need to check their role.
     * However, if the user is found, the verification should be based on their role. */
    const appUser = await AppUser.findOne({
      where: {
        username: { [Op.iLike]: username },
        deleted: '0',
        ...(userAccessState ? { role_id: userAccessState.role_id } : {}),
      },
    });

    if (isAdmin && !appUser) {
      return resUnauthorizedAccess({
        message: INVALID_USERNAME_PASSWORD,
        code: FORBIDDEN_CODE,
      });
    }

    //Password is required for SuperAdmin access
    if (appUser?.role_id === STATIC_ROLE.SuperAdmin) {
      if (!password) {
        return resBadRequest({ message: PASSWORD_REQUIRED });
      }

      const isPasswordValid = <any>await bcrypt.compare(password, appUser.pass!);

      if (!isPasswordValid) {
        return resUnauthorizedAccess({
          message: INVALID_USERNAME_PASSWORD,
          code: FORBIDDEN_CODE,
        });
      }
    }

    if (appUser && appUser.dataValues.is_active === '0') {
      return resUnauthorizedAccess({
        message: INACTIVE_USER,
        code: FORBIDDEN_CODE,
      });
    }

    //If the user state record is not found and user is not an admin user, then insert a new record to identify the interface through which the user accessed the application.
    if (appUser && appUser.role_id !== STATIC_ROLE.SuperAdmin && !userAccessState) {
      await UserApplicationAccessState.create({
        user_name: appUser?.username || '',
        role_id: appUser?.role_id || STATIC_ROLE.Customer, //We will certainly obtain the role ID, but there's a potential issue flagged by TS regarding undefined assignment. Therefore, we should set the customer role, assuming that initial access will always be through the customer interface.
        last_accessed_at: getLocalDate(),
      });
    }

    const otp = DEBUG_MODE ? DEBUG_MODE_OTP : generateRandomNumber(RANDOM_CODE);

    if (!appUser) {
      await AppUser.create({
        username,
        user_status: USER_STATUS.Verified,
        role_id: STATIC_ROLE.Customer,
        one_time_pass: otp,
        resend_otp_count: 0,
        otp_rejection_count: 0,
        is_active: '1',
        deleted: '0',
        created_date: getLocalDate(),
      });
    } else {
      await AppUser.update(
        {
          one_time_pass: otp,
          resend_otp_count: 0,
          otp_rejection_count: 0,
          // user_status: USER_STATUS.Verified,
          modified_by: appUser.dataValues.id,
          modified_date: getLocalDate(),
        },
        { where: { id: appUser.dataValues.id } }
      );
    }
    if (!DEBUG_MODE && !isAdmin) await sendTwoFactorOtp(username, otp);
    if (!DEBUG_MODE && isAdmin) await sendEmailOtp(username, otp);

    return resSuccess({
      message: OTP_SEND_SUCCESS,
    });
  } catch (e) {
    throw e;
  }
};

const sendEmailOtp = async (email: string, otp: string) => {
  sendAdminLoginOTPEmail({ otp: otp }, email);
};

const verifySmsOTP = async (phone_number: string, otp_value: string) => {
  const res: any = await verifyTwoFactorOtp(phone_number, otp_value);

  if (res.data.Status === 'Success') return true;
  else return false;
};

const verifyAlternateOTP = async (
  id: number,
  otp: string,
  alternate_phone: string,
  relation_id: number
) => {
  try {
    const appUser = await AppUser.findOne({
      where: {
        id: id,
        deleted: '0',
        is_active: '1',
      },
    });

    if (!appUser) {
      return resNotFound({ message: USER_NOT_FOUND });
    }

    if (otp === appUser.dataValues.one_time_pass) {
      if (!DEBUG_MODE) {
        const res = await verifySmsOTP(alternate_phone, otp);
        if (res) {
          await UserInformation.update(
            {
              alternate_phone: alternate_phone,
              relation_id: relation_id,
              modified_by: id,
              modified_date: getLocalDate(),
            },
            { where: { app_user_id: id } }
          );
          return resSuccess({ message: ALT_OTP_VALIDATED });
        }
        return resError({ message: INVALID_OTP });
      } else {
        await UserInformation.update(
          {
            alternate_phone: alternate_phone,
            relation_id: relation_id,
            modified_by: id,
            modified_date: getLocalDate(),
          },
          { where: { app_user_id: id } }
        );
        return resSuccess({ message: ALT_OTP_VALIDATED });
      }
    } else {
      if (MAX_OTP_REJECTION_COUNT <= appUser.dataValues.otp_rejection_count) {
        return resError({ message: OTP_EXPIRED });
      }

      await AppUser.update(
        {
          otp_rejection_count: appUser.dataValues.otp_rejection_count + 1,
        },
        { where: { id: appUser.dataValues.id } }
      );
      return resError({ message: INVALID_OTP });
    }
  } catch (e) {
    throw e;
  }
};

export const verifyOTP = async (req: Request) => {
  const { username, otp, role, alternate_phone, relation_id } = req.body;
  const tokenRes = jwtTokenRes(req.headers.authorization);

  if (tokenRes?.id) {
    const res = await verifyAlternateOTP(tokenRes?.id, otp, alternate_phone, relation_id);
    return res;
  } else {
    if (!username) {
      return resNotFound({ message: RequireMessage('Username') });
    }

    //Please verify which interface was accessed by this user.
    const userAccessState = await UserApplicationAccessState.findOne({
      where: { user_name: username },
    });

    const appUser = await AppUser.findOne({
      where: {
        username: { [Op.iLike]: username },
        deleted: '0',
        is_active: '1',
        ...(userAccessState ? { role_id: userAccessState.role_id } : {}),
      },
    });

    if (!appUser) {
      return resNotFound({ message: USER_NOT_FOUND });
    }

    try {
      let is2FactorOtpVerified = false;
      if (!DEBUG_MODE && appUser.dataValues.role_id !== STATIC_ROLE.SuperAdmin) {
        const res = await verifySmsOTP(username, otp);
        if (res) {
          is2FactorOtpVerified = true;
        }
      } else {
        is2FactorOtpVerified = true;
      }
      if (is2FactorOtpVerified && otp === appUser.dataValues.one_time_pass) {
        const jwtPayload = {
          id: appUser.dataValues.id,
          role_id: appUser.dataValues.role_id,
        };

        const tokenExpiryUnixTime = generateUnixTimestampUsingTimespan(
          TOKEN_EXPIRY_HOURS * 60 * 60
        );

        const refreshTokenExpiryUnixTime = generateUnixTimestampUsingTimespan(
          REFRESH_TOKE_EXPIRY_HOURS * 60 * 60
        );

        const { token, refreshToken } = createUserJWT({
          data: jwtPayload,
          tokenExpiryHours: TOKEN_EXPIRY_HOURS,
          refreshTokenExpiryHours: REFRESH_TOKE_EXPIRY_HOURS,
        });

        await AppUser.update(
          {
            one_time_pass: null,
            otp_rejection_count: 0,
            resend_otp_count: 0,
            last_login_date: getLocalDate(),
            // user_status: USER_STATUS.Verified,
          },
          { where: { id: appUser.dataValues.id } }
        );

        // if (appUser.dataValues.user_status !== USER_STATUS.ProfileCompleted) {
        //   await AppUser.update(
        //     {
        //       user_status: USER_STATUS.Verified,
        //     },
        //     { where: { id: appUser.dataValues.id } }
        //   );
        // }

        //Check whether user has multiple profiles (Like Customer and Trainer)
        const userProfiles = await AppUser.findAll({
          attributes: [
            [Sequelize.literal(`"pp"."media_url"`), 'profile_url'],
            [Sequelize.literal(`"user_information"."full_name"`), 'profile_name'],
            'role_id',
            'id',
          ],
          include: [
            {
              required: false,
              model: AppMedia,
              as: 'pp',
              attributes: [],
              where: {
                entity_type: EntityType.Profile,
                entity_record_id: { [Op.eq]: Sequelize.col('"app_users"."id"') },
                deleted: '0',
              },
            },
            {
              model: UserInformation,
              attributes: [],
            },
          ],
          where: {
            username: username,
            deleted: '0',
            is_active: '1',
          },
        });
        const hasMultipleProfiles: boolean = userProfiles?.length > 1 ? true : false;

        const encryptRes = await clientEncryptData(
          JSON.stringify({
            status_label: USER_STATUS_LABEL[appUser.dataValues.user_status],
            status: appUser.dataValues.user_status,
            token,
            refresh_token: refreshToken,
            token_expiry_unix_time: tokenExpiryUnixTime,
            refresh_token_expiry_unix_time: refreshTokenExpiryUnixTime,
            user_id: appUser.dataValues.id,
            has_multiple_profiles: hasMultipleProfiles,
            user_profile: userProfiles.find((item) => item.id === appUser.dataValues.id),
            alternate_user_profile: userProfiles.find((item) => item.id !== appUser.dataValues.id),
          }),
          req.headers?.['x-cck']
        );

        if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
          return encryptRes;
        }

        return resSuccess({
          data: encryptRes.data,
          message: OTP_VALIDATED,
        });
      } else {
        if (MAX_OTP_REJECTION_COUNT <= appUser.dataValues.otp_rejection_count) {
          return resError({ message: OTP_EXPIRED });
        }

        await AppUser.update(
          {
            otp_rejection_count: appUser.dataValues.otp_rejection_count + 1,
          },
          { where: { id: appUser.dataValues.id } }
        );

        return resError({ message: INVALID_OTP });
      }
    } catch (e) {
      throw e;
    }
  }
};

export const resendOTP = async (req: Request) => {
  try {
    const { username } = req.body;

    const appUser = await AppUser.findOne({
      where: { username: { [Op.iLike]: username }, deleted: '0' },
    });

    if (!appUser) {
      return resNotFound({ message: USER_NOT_FOUND });
    }

    if (appUser.dataValues.resend_otp_count >= MAX_RESEND_OTP_COUNT) {
      return resError({ message: OTP_RESEND_MAX_LIMIT_EXCCEDED });
    }

    const otp = generateRandomNumber(RANDOM_CODE);

    await AppUser.update(
      {
        one_time_pass: otp,
        resend_otp_count: appUser.dataValues.resend_otp_count + 1,
        otp_rejection_count: 0,
        modified_by: appUser.dataValues.id,
        modified_date: getLocalDate(),
      },
      { where: { id: appUser.dataValues.id } }
    );

    if (!DEBUG_MODE) await sendTwoFactorOtp(username, otp);

    return resSuccess();
  } catch (e) {
    throw e;
  }
};

export const refreshAuthorizationToken = async (req: Request) => {
  const refreshToken = req.body.refresh_token;
  const result = verifyJWT(refreshToken);
  if (result.code === DEFAULT_STATUS_CODE_SUCCESS) {
    const appUser = await AppUser.findOne({
      where: { id: result.data.id, deleted: '0' },
    });
    if (!appUser) {
      return resNotFound({ message: USER_NOT_FOUND_WITH_REFRESH_TOKEN });
    }
    const jwtPayload = {
      id: appUser.dataValues.id,
      role_id: appUser.dataValues.role_id,
    };
    const { token, refreshToken } = createUserJWT({
      data: jwtPayload,
      tokenExpiryHours: TOKEN_EXPIRY_HOURS,
      refreshTokenExpiryHours: REFRESH_TOKE_EXPIRY_HOURS,
    });
    return resSuccess({ data: { token, refresh_token: refreshToken } });
  } else if (
    result.code === UNAUTHORIZED_ACCESS_CODE &&
    result.message === JWT_EXPIRED_ERROR_NAME
  ) {
    return result;
  }
  return resUnknownError(result);
};

export const changePassword = async (req: Request) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

  const appUser = await AppUser.findOne({ where: { id: tokenRes.id, deleted: '0' } });
  if (!appUser) {
    return resBadRequest({ message: INVALID_USERNAME_PASSWORD });
  }

  const isPasswordValid = <any>await bcrypt.compare(req.body.old_password, appUser.pass ?? '');

  if (!isPasswordValid) {
    return resBadRequest({ message: INVALID_USERNAME_PASSWORD });
  }

  const pass_hash = await bcrypt.hash(req.body.new_password, Number(PASSORD_SOLT));

  await AppUser.update(
    {
      pass: pass_hash,
      modified_date: getLocalDate(),
      modified_by: tokenRes.id,
    },
    { where: { id: appUser.dataValues.id } }
  );
  return resSuccess({ message: PASSWORD_UPDATED_SUCCESS });
};

export const switchInterface = async (req: Request) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  //Check whether user exist and active! If not then return unauthorized access.
  const appUser = await AppUser.findOne({
    where: { id: tokenRes?.id, deleted: '0', is_active: '1' },
  });

  if (!appUser) return resUnauthorizedAccess();

  const userAccessState = await UserApplicationAccessState.findOne({
    where: { user_name: appUser.username },
  });

  if (!userAccessState) return resNotFound();

  const altUserRoleId: number =
    appUser.role_id === STATIC_ROLE.Customer ? STATIC_ROLE.Trainer : STATIC_ROLE.Customer;

  /* Find user with alternate role,
   * If current interface is customer then check for trainer
   * If current interface is trainer then check for customer
   * User Exist? Yes, then generate a new token with alternate role and update Applicaiton Access State table with lastly accessed role_id
   * Otherwise return unathorized access.*/
  const altUser = await AppUser.findOne({
    where: {
      username: userAccessState.user_name,
      deleted: '0',
      is_active: '1',
      role_id: altUserRoleId,
    },
  });

  if (!altUser) return resUnauthorizedAccess();

  if (altUserRoleId !== userAccessState.role_id) {
    await UserApplicationAccessState.update(
      {
        role_id: altUserRoleId,
        last_accessed_at: getLocalDate(),
      },
      { where: { user_name: appUser.username } }
    );
  }

  const jwtPayload = {
    id: altUser.dataValues.id,
    role_id: altUserRoleId,
  };

  const tokenExpiryUnixTime = generateUnixTimestampUsingTimespan(TOKEN_EXPIRY_HOURS * 60 * 60);

  const refreshTokenExpiryUnixTime = generateUnixTimestampUsingTimespan(
    REFRESH_TOKE_EXPIRY_HOURS * 60 * 60
  );

  const { token, refreshToken } = createUserJWT({
    data: jwtPayload,
    tokenExpiryHours: TOKEN_EXPIRY_HOURS,
    refreshTokenExpiryHours: REFRESH_TOKE_EXPIRY_HOURS,
  });

  const userProfiles = await AppUser.findAll({
    attributes: [
      [Sequelize.literal(`"pp"."media_url"`), 'profile_url'],
      [Sequelize.literal(`"user_information"."full_name"`), 'profile_name'],
      'role_id',
      'id',
    ],
    include: [
      {
        required: false,
        model: AppMedia,
        as: 'pp',
        attributes: [],
        where: {
          entity_type: EntityType.Profile,
          entity_record_id: { [Op.eq]: Sequelize.col('"app_users"."id"') },
          deleted: '0',
        },
      },
      {
        model: UserInformation,
        attributes: [],
      },
    ],
    where: {
      username: userAccessState.user_name,
      deleted: '0',
      is_active: '1',
    },
  });

  return resSuccess({
    data: {
      user_id: altUser.dataValues.id,
      token,
      refresh_token: refreshToken,
      token_expiry_unix_time: tokenExpiryUnixTime,
      refresh_token_expiry_unix_time: refreshTokenExpiryUnixTime,
      role: USER_TYPE_LABEL[
        altUserRoleId === STATIC_ROLE.Customer ? STATIC_ROLE.Customer : STATIC_ROLE.Trainer
      ],
      alternate_user_profile: userProfiles.find((item) => item.id === appUser.dataValues.id),
      user_profile: userProfiles.find((item) => item.id !== appUser.dataValues.id),
    },
  });
};

export const storeCryptoKey = async (req: Request) => {
  try {
    const { cryptoCipherIV, cryptoCipherKey, secretKey } = req.body;

    await CprMatrix.create({
      sec_key: secretKey,
      cc_key: cryptoCipherKey,
      cc_iv: cryptoCipherIV,
      created_date: getLocalDate(),
    });

    return resSuccess();
  } catch (e) {
    throw e;
  }
};
