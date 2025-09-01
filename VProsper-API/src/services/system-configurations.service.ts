import { Request } from 'express';
import { getLocalDate, resBadRequest, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, QueryTypes, Sequelize, Transaction } from 'sequelize';
import SystemConfigurations from '../model/system-configurations.model';
import SystemConfigurationsGroups from '../model/system-configuration-groups.model';
import {
  DEFAULT_STATUS_SUCCESS_SMS,
  RANDOM_THEME,
  RequireMessage,
  SYSTEM_CONFIG_SUCCESS,
  createMessage,
  notFoundMessage,
} from '../utils/app-messages';
import SystemConfigurationsTabs from '../model/system-configurations-tab.model';
import { APP_CONTENT_TYPE_CONFIG_KEYS } from '../utils/app-constants';
import { APP_CONTENT_TYPE, STATIC_ROLE, SYSTEM_CONFIGURATION_KEYS } from '../utils/app-enumeration';
import dbContext from '../config/dbContext';
import { jwtTokenRes } from '../helpers/jwt.helper';
import UserPreference from '../model/user-preference.model';
import axios from 'axios';
import {
  SMS_API_ENDPOINT,
  SMS_API_ENDPOINT_REMAINING_BALANCE,
  SMS_API_KEY,
} from '../config/env.var';
import { smsRemainingBalanceEmail } from './email-notification.service';
import AppUser from '../model/app-user.model';
import { saveServerLowBalanceMailLog } from '../helpers/log.hepler';

export const getAllSystemConfigurations = async (req: any) => {
  const menu_id = req.params.id;
  try {
    const findSystemConfigurations = await SystemConfigurations.findAll({
      include: [
        {
          required: true,
          model: SystemConfigurationsGroups,
          as: 'GI',
          attributes: [],
          include: [
            {
              required: true,
              model: SystemConfigurationsTabs,
              as: 'ST',
              attributes: [],
              where: { menu_id: menu_id },
            },
          ],
        },
      ],
      where: {
        can_change: '1',
      },
      attributes: [
        'id',
        'config_key',
        'config_value',
        'user_friendly_name',
        'display_sequence',
        'modified_date',
        'control_type',
        [Sequelize.literal('"GI"."group_title"'), 'group_title'],
        [Sequelize.literal('"GI"."display_sequence"'), 'group_display_sequence'],
        [Sequelize.literal('"GI"."config_tab"'), 'config_tab'],
        [Sequelize.literal('"GI->ST"."id"'), 'tab_id'],
        [Sequelize.literal('"GI->ST"."tab_title"'), 'tab_title'],
        [Sequelize.literal('"GI->ST"."tab_sequence"'), 'tab_sequence'],
        'max_length',
      ],
    });

    return resSuccess({
      data: findSystemConfigurations,
    });
  } catch (e) {
    throw e;
  }
};

export const getSystemConfigurationsByKey = async (req: any) => {
  try {
    const config_key = req.params.config_key;
    const findSystemConfigurations = await getSystemConfigurationValueByKey(config_key);

    if (!findSystemConfigurations) {
      return resNotFound({ message: notFoundMessage('SystemConfigurations') });
    }

    return resSuccess({
      data: findSystemConfigurations,
    });
  } catch (e) {
    throw e;
  }
};

export const getSystemConfigurationValueByKey = async (configKey: string, trn?: Transaction) => {
  return await SystemConfigurations.findOne({
    where: {
      config_key: configKey,
    },
    attributes: ['config_value', 'user_friendly_name'],
    transaction: trn,
  });
};

export const getSystemConfigurationsForMultipleKeys = async (
  configKey: string,
  trn?: Transaction
) => {
  const keys = configKey.split('||');
  return await Promise.all(
    keys.map(async (key) => {
      return await SystemConfigurations.findOne({
        where: {
          config_key: key.trim(), // Trim whitespace around each key
        },
        attributes: [
          ['user_friendly_name', 'type'],
          ['config_value', 'value'],
        ],
        transaction: trn,
      });
    })
  );
};

export const systemConfigurationUpdate = async (req: any) => {
  var systemConfguration = req.body;

  try {
    systemConfguration.forEach((item: { id: any; config_value: any }) => {
      updateSystemConfiguration(item.id, item.config_value);
    });

    return resSuccess({
      data: systemConfguration,
      message: SYSTEM_CONFIG_SUCCESS,
    });
  } catch (e) {
    throw e;
  }
};

async function updateSystemConfiguration(configId: any, configValue: any) {
  return await SystemConfigurations.update(
    {
      config_value: configValue,
    },
    { where: { id: configId, group_id: { [Op.ne]: 0 } } }
  );
}

export const getAppContent = async (req: Request) => {
  try {
    if (!req.query.ct) {
      return resBadRequest({ message: RequireMessage('Content type (ct)') });
    }
    const contentType = Number(req.query.ct);
    if (
      ![
        APP_CONTENT_TYPE.AboutVp,
        APP_CONTENT_TYPE.PrivacyPolicy,
        APP_CONTENT_TYPE.TermsOfService,
        APP_CONTENT_TYPE.VPContact,
      ].includes(contentType)
    ) {
      return resNotFound({ message: notFoundMessage('Content type') });
    }

    let resConfig;
    if (contentType === APP_CONTENT_TYPE.VPContact) {
      resConfig = await getSystemConfigurationsForMultipleKeys(
        APP_CONTENT_TYPE_CONFIG_KEYS[contentType as APP_CONTENT_TYPE]
      );

      if (!resConfig) {
        return resNotFound({ message: notFoundMessage('Content') });
      }

      return resSuccess({ data: resConfig });
    } else {
      resConfig = await getSystemConfigurationValueByKey(
        APP_CONTENT_TYPE_CONFIG_KEYS[contentType as APP_CONTENT_TYPE]
      );

      if (!(resConfig && resConfig.dataValues)) {
        return resNotFound({ message: notFoundMessage('Content') });
      }

      return resSuccess({
        data: {
          type: resConfig?.dataValues.user_friendly_name,
          value: resConfig?.dataValues.config_value,
        },
      });
    }
  } catch (e) {
    throw e;
  }
};

export const getUserTheme = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const userTheme = await dbContext.query(`select * FROM get_user_theme('${tokenRes.id}')`, {
      type: QueryTypes.SELECT,
    });
    return resSuccess({
      data: userTheme,
    });
  } catch (error) {
    throw error;
  }
};

export const createUserPreferenceTheme = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { preference_key, preference_value } = req.body;

    const existingTheme = await UserPreference.findOne({
      where: {
        user_id: tokenRes.id,
      },
    });

    if (existingTheme && preference_value === 0) {
      existingTheme.destroy();
      return resSuccess({
        message: RANDOM_THEME,
        data: existingTheme,
      });
    }

    const themeName = await SystemConfigurationsGroups.findOne({
      where: {
        id: preference_value,
      },
    });

    if (!existingTheme && preference_value === 0) {
      return resSuccess({
        message: createMessage('Preference Theme'),
      });
    }

    let userPreferenceTheme;

    if (existingTheme) {
      userPreferenceTheme = await existingTheme.update({
        preference_key: preference_key || existingTheme.preference_key,
        preference_value: preference_value || existingTheme.preference_value,
      });
    } else {
      userPreferenceTheme = await UserPreference.create({
        user_id: tokenRes.id,
        preference_key: preference_key || '',
        preference_value: preference_value || '',
      });
    }

    return resSuccess({
      message: `${themeName?.dataValues.group_title} Theme Selected`,
      data: userPreferenceTheme,
    });
  } catch (error) {
    throw error;
  }
};

export const getPaymentChargePercentage = async () => {
  const transactionChargeApplicableConfig = await getSystemConfigurationValueByKey(
    SYSTEM_CONFIGURATION_KEYS.PaymentTransactionChargeApplicable
  );

  if (transactionChargeApplicableConfig?.dataValues?.config_value === '1') {
    const transactionChargeConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.PaymentTransactionCharge
    );

    return Number(transactionChargeConfig?.dataValues?.config_value) || null;
  }
};

export const sendEmailOnLowSmsBalance = async () => {
  const serverLowBalancePayload = {
    requestTime: getLocalDate(),
    url: `${SMS_API_ENDPOINT}${SMS_API_KEY}/${SMS_API_ENDPOINT_REMAINING_BALANCE}`,
    responseTime: getLocalDate(),
    response: null,
    configValue: '',
  };

  try {
    const resConfig = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.SmsLowBalanceNotification
    );

    if (!(resConfig && resConfig.dataValues)) {
      return resNotFound({ message: notFoundMessage('Configration') });
    }

    const response = await axios.get(
      `${SMS_API_ENDPOINT}${SMS_API_KEY}/${SMS_API_ENDPOINT_REMAINING_BALANCE}`
    );

    serverLowBalancePayload.configValue = resConfig.dataValues.config_value;
    serverLowBalancePayload.response = response.data;
    serverLowBalancePayload.responseTime = getLocalDate();

    if (response && response.data && response.data.Status === DEFAULT_STATUS_SUCCESS_SMS) {
      if (Number(response.data.Details) <= Number(resConfig.dataValues.config_value)) {
        const adminUser = await AppUser.findOne({ where: { role_id: STATIC_ROLE.SuperAdmin } });
        if (adminUser && adminUser.dataValues) {
          smsRemainingBalanceEmail(
            { remaining_balance: response.data.Details },
            adminUser.dataValues.username
          );
        }
      }
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      serverLowBalancePayload.response = e?.response?.data;
    } else {
      serverLowBalancePayload.response = e;
    }

    throw e;
  } finally {
    serverLowBalancePayload.responseTime = getLocalDate();
    saveServerLowBalanceMailLog(serverLowBalancePayload);
  }
};
