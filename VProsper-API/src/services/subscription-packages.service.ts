import { Request } from 'express';
import {
  parseInteger,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  getPaymentSummary,
  getDbFormattedDate,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  MIN_MAX_VALIDATION,
  NOT_FOUND,
  RequireMessage,
  UNPROCESSABLE_ENTITY_CODE,
  activeInactiveMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failDeleteMessage,
  failUpdatedMessage,
  itemHasExistsSubscription,
  notFoundMessage,
  restoredMessage,
  updateMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import SubscriptionPackages from '../model/subscription-packages.model';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { ENTITY_TYPE, STATIC_ROLE, SUBSCRIPTION_STATUS } from '../utils/app-enumeration';
import { getPaymentChargePercentage } from './system-configurations.service';
import { HAS_SUBSCRIPTION_ERROR_NAME } from '../utils/app-constants';
import Subscription from '../model/subscription.model';

export const createSubscriptionPackages = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const {
      package_title,
      package_description,
      target_audience,
      package_price,
      package_discounted_price,
      expire_in_days,
      allow_extension,
      extension_price,
      extension_expire_in_days,
      publish_date,
      is_active,
      library_content,
      library_directory,
    } = req.body;

    const existingSubscriptionPackages = await SubscriptionPackages.findOne({
      where: {
        package_title: package_title,
        deleted: '0',
      },
    });

    if (existingSubscriptionPackages) {
      return resError({
        message: duplicateMessage('Subscription Package'),
      });
    }

    const createSubscriptionPackages = await SubscriptionPackages.create({
      package_title: package_title,
      package_description: package_description,
      target_audience: target_audience,
      package_price: parseInteger(package_price),
      package_discounted_price: parseInteger(package_discounted_price),
      expire_in_days: expire_in_days ? expire_in_days : null,
      allow_extension: allow_extension,
      extension_price: parseInteger(extension_price),
      extension_expire_in_days: extension_expire_in_days,
      publish_date: publish_date,
      is_active: is_active,
      created_date: getLocalDate(),
      created_by: tokenRes.id,
      library_content: library_content || [],
      library_directory: library_directory || [],
    });

    return resSuccess({
      message: createMessage('Subscription Package'),
      data: createSubscriptionPackages,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllSubscriptionPackage = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { query, sd } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const totalItems = await (<any>SubscriptionPackages.count(<any>{
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              package_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
        tokenRes?.role_id !== STATIC_ROLE.SuperAdmin
          ? {
              target_audience: {
                [Op.in]: [
                  'UT',
                  tokenRes.role_id === STATIC_ROLE.Trainer
                    ? 'T'
                    : tokenRes.role_id === STATIC_ROLE.Customer
                    ? 'U'
                    : '',
                ],
              },
              publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
            }
          : {},
      ],
    }));

    data.totalItems = Number(totalItems);

    const findSubscriptionPackage = await SubscriptionPackages.findAll({
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      attributes: [
        'id',
        'package_title',
        'package_description',
        [
          Sequelize.literal(
            `CASE "subscription_packages"."target_audience" WHEN 'UT' THEN  'User & Trainer' WHEN 'U' THEN  'User' WHEN 'T' THEN  'Trainer' ELSE 'Unknown' END`
          ),
          'target_audience',
        ],
        'package_price',
        'package_discounted_price',
        'expire_in_days',
        'allow_extension',
        'extension_price',
        'extension_expire_in_days',
        'publish_date',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        [
          Sequelize.literal(
            ` (SELECT CASE
              WHEN COUNT(1) > 0 THEN '1'
              ELSE '0'
             END 
             FROM subscriptions 
             WHERE entity_type = ${ENTITY_TYPE.SubscriptionPackages}
             AND subscription_packages.id = subscriptions.entity_record_id
             AND (CURRENT_TIMESTAMP < subscriptions.expiry_date OR subscriptions.expiry_date is null)
             AND subscribed_by = ${tokenRes.id}
             AND subscription_status = ${SUBSCRIPTION_STATUS.SubscriptionConfirmed})`
          ),
          'has_subscribed',
        ],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
      ],
      include: [
        {
          model: AppUser,
          as: 'CB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'MB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        query
          ? {
              package_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' },
            }
          : {},
        tokenRes?.role_id !== STATIC_ROLE.SuperAdmin
          ? {
              target_audience: {
                [Op.in]: [
                  'UT',
                  tokenRes.role_id === STATIC_ROLE.Trainer
                    ? 'T'
                    : tokenRes.role_id === STATIC_ROLE.Customer
                    ? 'U'
                    : '',
                ],
              },
              publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
            }
          : {},
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findSubscriptionPackage },
    });
  } catch (e) {
    throw e;
  }
};

export const getSubscriptionPackageById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const SubscriptionPackageId = req.params.id; // Assuming 'id' is the parameter in the request

    const { sp } = req.query;

    const transactionChargePercentage = await getPaymentChargePercentage();

    const findSubscriptionPackage = await SubscriptionPackages.findOne({
      attributes: [
        'id',
        'package_title',
        'package_description',
        'target_audience',
        'package_price',
        'package_discounted_price',
        'expire_in_days',
        'allow_extension',
        'extension_price',
        'extension_expire_in_days',
        'publish_date',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        'created_by',
        'modified_by',
        'library_directory',
        'library_content',
        [
          Sequelize.literal(
            `(SELECT CASE
              WHEN COUNT(1) > 0 THEN '1'
              ELSE '0'
             END 
             FROM subscriptions 
             WHERE entity_type = ${ENTITY_TYPE.SubscriptionPackages}
             AND subscription_packages.id = subscriptions.entity_record_id
             AND (CURRENT_TIMESTAMP < subscriptions.expiry_date OR subscriptions.expiry_date is null)
             AND subscribed_by = ${tokenRes.id}
             AND subscription_status = ${SUBSCRIPTION_STATUS.SubscriptionConfirmed})`
          ),
          'has_subscribed',
        ],
        [
          Sequelize.literal(
            `(select * from get_subscription_package_library_items(${SubscriptionPackageId}))`
          ),
          'library_items',
        ],
        [
          Sequelize.literal(
            `(SELECT ${
              transactionChargePercentage && transactionChargePercentage > 0
                ? `COALESCE(package_discounted_price,package_price) * ${
                    transactionChargePercentage / 100
                  }`
                : '0.00'
            })`
          ),
          'transaction_charge',
        ],
        [Sequelize.literal(`(SELECT 0.00)`), 'tax'],
      ],
      where: [
        { id: SubscriptionPackageId },
        !(sp && sp === 'true') ? { deleted: '0' } : {},
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin
            ? !(sp && sp === 'true')
              ? { is_active: { [Op.eq]: '1' } }
              : {}
            : {}),
        },
      ],
    });

    if (!findSubscriptionPackage) {
      return resNotFound({ message: notFoundMessage('Subscription Package') });
    }

    let resPaymentSummary;
    if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) {
      resPaymentSummary = await getPaymentSummary({
        cost: findSubscriptionPackage.dataValues.package_price,
        discount_cost: findSubscriptionPackage.dataValues.package_discounted_price,
        user_id: tokenRes.id,
      });

      if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return resPaymentSummary;
      }
    }

    return resSuccess({
      data: {
        ...findSubscriptionPackage.dataValues,
        payment_summary: resPaymentSummary ? resPaymentSummary.data : null,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const updateSubscriptionPackage = async (req: Request) => {
  try {
    const SubscriptionPackageId = req.params.id;
    const {
      package_title,
      package_description,
      target_audience,
      package_price,
      package_discounted_price,
      expire_in_days,
      allow_extension,
      extension_price,
      extension_expire_in_days,
      publish_date,
      is_active,
      library_content,
      library_directory,
      subscription_consent,
    } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure SubscriptionPackageId is provided in the request params
    if (!SubscriptionPackageId) {
      return resError({
        message: RequireMessage('Subscription Package Id'),
      });
    }

    // Check if the Subscription Package exists
    const existingSubscriptionPackage = await SubscriptionPackages.findByPk(SubscriptionPackageId);

    if (!existingSubscriptionPackage) {
      return resError({
        message: notFoundMessage('Subscription Package'),
      });
    }

    if (subscription_consent !== '1') {
      let isChanged = false;

      if (!existingSubscriptionPackage.dataValues.library_content) {
        if (library_content && library_content.length > 0) {
          isChanged = true;
        }
      } else if (existingSubscriptionPackage.dataValues.library_content.length > 0) {
        if (!library_content || library_content.length === 0) {
          isChanged = true;
        } else if (
          !existingSubscriptionPackage.dataValues.library_content.every((element) =>
            library_content.includes(element)
          )
        ) {
          isChanged = true;
        }
      }

      if (!isChanged) {
        if (!existingSubscriptionPackage.dataValues.library_directory) {
          if (library_directory && library_directory.length > 0) {
            isChanged = true;
          }
        } else if (existingSubscriptionPackage.dataValues.library_directory.length > 0) {
          if (!library_directory || library_directory.length === 0) {
            isChanged = true;
          } else if (
            !existingSubscriptionPackage.dataValues.library_directory.every((element) =>
              library_directory.includes(element)
            )
          ) {
            isChanged = true;
          }
        }
      }

      if (isChanged) {
        const findSubscription = await Subscription.findOne({
          where: {
            entity_record_id: existingSubscriptionPackage.dataValues.id,
            entity_type: ENTITY_TYPE.SubscriptionPackages,
            subscription_status: SUBSCRIPTION_STATUS.SubscriptionConfirmed,
          },
        });

        if (findSubscription && findSubscription.dataValues) {
          return resError({
            code: UNPROCESSABLE_ENTITY_CODE,
            message: itemHasExistsSubscription('deletion'),
            data: HAS_SUBSCRIPTION_ERROR_NAME,
          });
        }
      }
    }

    // Update the Subscription Package
    const [update] = await SubscriptionPackages.update(
      {
        package_title: package_title || existingSubscriptionPackage.package_title,
        package_description: package_description || existingSubscriptionPackage.package_description,
        target_audience: target_audience || existingSubscriptionPackage.target_audience,
        package_price:
          parseInteger(package_price) || parseInteger(existingSubscriptionPackage.package_price),
        package_discounted_price: parseInteger(package_discounted_price),
        expire_in_days: parseInteger(expire_in_days),
        allow_extension: allow_extension || existingSubscriptionPackage.allow_extension,
        extension_price: extension_price || existingSubscriptionPackage.extension_price,
        extension_expire_in_days:
          extension_expire_in_days || existingSubscriptionPackage.extension_expire_in_days,
        publish_date: publish_date || existingSubscriptionPackage.publish_date,
        is_active: is_active || existingSubscriptionPackage.is_active,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
        library_content: library_content || existingSubscriptionPackage.library_content,
        library_directory: library_directory || existingSubscriptionPackage.library_directory,
      },
      {
        where: {
          id: SubscriptionPackageId,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedSubscriptionPackage = await SubscriptionPackages.findByPk(SubscriptionPackageId);
      return resSuccess({
        message: updateMessage('Subscription Package'),
        data: updatedSubscriptionPackage,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Subscription Package'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteSubscriptionPackage = async (req: Request) => {
  try {
    const SubscriptionPackageId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    // Ensure SubscriptionPackageId is provided in the request params
    if (!SubscriptionPackageId) {
      return resError({
        message: RequireMessage(' Subscription Package Id'),
      });
    }

    // Check if the  SubscriptionPackage exists
    const existingSubscriptionPackage = await SubscriptionPackages.findByPk(SubscriptionPackageId);

    if (!existingSubscriptionPackage) {
      return resError({
        message: notFoundMessage('Subscription Package'),
      });
    }

    // Soft delete the  SubscriptionPackage by setting the deleted flag
    const update = await SubscriptionPackages.update(
      {
        deleted: existingSubscriptionPackage.deleted === '1' ? '0' : '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: SubscriptionPackageId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message:
          existingSubscriptionPackage.deleted === '1'
            ? restoredMessage(`Subscription Package [${existingSubscriptionPackage.package_title}]`)
            : deleteMessage('Subscription Package'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('Subscription Package'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeSubscriptionPackage = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findService = await SubscriptionPackages.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    if (!findService) {
      return resNotFound({ message: NOT_FOUND });
    }
    const { is_active } = req.body;
    const activeService = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const ActService = await SubscriptionPackages.update(activeService, {
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });
    return resSuccess({
      data: ActService,
      message: activeInactiveMessage('Subscription Package', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};
