import { Request } from 'express';
import dbContext from '../config/dbContext';
import { DEFAULT_PAYMENT_CURRENCY } from '../config/env.var';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Subscription from '../model/subscription.model';
import {
  ENTITY_TYPE,
  ENTITY_TYPE_LABEL,
  PAYMENT_DESCRIPTION,
  PAYMENT_ENTITY_TYPE_ENUM,
  SUBSCRIPTION_STATUS,
  SYSTEM_CONFIGURATION_KEYS,
  TAX_COMPONENT,
  TAX_TRANSACTION_ENTITY_TYPE,
} from '../utils/app-enumeration';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  NOT_FOUND_CODE,
  failCreateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import {
  calculateExpiry,
  parseInteger,
  getLocalDate,
  resNotFound,
  resSuccess,
  resUnknownError,
  getPaymentSummary,
  clientEncryptData,
} from '../utils/shared-functions';
import { generatePaymentOrder } from './payment.service';
import {
  getPaymentChargePercentage,
  getSystemConfigurationValueByKey,
} from './system-configurations.service';
import SubscriptionPackages from '../model/subscription-packages.model';
import LibraryDirectories from '../model/library-directories.model';
import LibraryContent from '../model/library-content.model';
import Events from '../model/events.model';
import { Sequelize } from 'sequelize';
import AppUser from '../model/app-user.model';
import TaxTransaction from '../model/tax-transaction.model';

const getPriceInfo = async (entity_type: number, entity_record_id: number) => {
  let priceInfo: any = {};

  switch (entity_type) {
    case ENTITY_TYPE.SubscriptionPackages:
      const findSubscriptionPackage = await SubscriptionPackages.findOne({
        where: { id: entity_record_id, deleted: '0' },
      });

      if (!findSubscriptionPackage) {
        return resNotFound({ message: notFoundMessage('Subscription Package') });
      }
      priceInfo = {
        package_discounted_price: findSubscriptionPackage.package_discounted_price,
        package_price: findSubscriptionPackage.package_price,
        expire_in_days: findSubscriptionPackage.expire_in_days,
        extension_expire_in_days: findSubscriptionPackage.extension_expire_in_days,
        extension_price: findSubscriptionPackage.extension_price,
      };
      break;
    case ENTITY_TYPE.LibraryDirectory:
      const findLibraryDirectory = await LibraryDirectories.findOne({
        where: { id: entity_record_id, deleted: '0', is_premium: '1' },
      });
      if (!findLibraryDirectory) {
        return resNotFound({ message: notFoundMessage('Library Directory') });
      }
      priceInfo = {
        package_discounted_price: findLibraryDirectory.dataValues.course_discounted_price,
        package_price: findLibraryDirectory.dataValues.course_price,
        expire_in_days: null,
        extension_price: null,
        extension_expire_in_days: null,
      };
      break;
    case ENTITY_TYPE.LibraryContent:
      const findLibraryContent = await LibraryContent.findOne({
        where: { id: entity_record_id, deleted: '0', is_premium: '1' },
      });
      if (!findLibraryContent) {
        return resNotFound({ message: notFoundMessage('Library Content') });
      }
      priceInfo = {
        package_discounted_price: findLibraryContent.dataValues.content_discounted_price,
        package_price: findLibraryContent.dataValues.content_price,
        expire_in_days: null,
        extension_price: null,
        extension_expire_in_days: null,
      };
      break;
    case ENTITY_TYPE.Event:
      const findEvent = await Events.findOne({
        where: { id: entity_record_id, deleted: '0', is_paid_event: '1' },
      });
      if (!findEvent) {
        return resNotFound({ message: notFoundMessage('Event') });
      }
      priceInfo = {
        package_discounted_price: null,
        package_price: findEvent.dataValues.registration_fee,
        expire_in_days: null,
        extension_price: null,
        extension_expire_in_days: null,
      };
      break;
    default:
  }

  return priceInfo;
};

export const addSubscription = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { entity_type, entity_record_id, allow_extension } = req.body;

    const priceInfo = await getPriceInfo(entity_type, entity_record_id);

    if (priceInfo.code === NOT_FOUND_CODE) {
      return priceInfo;
    }

    const resPaymentSummary = await getPaymentSummary({
      cost: priceInfo.package_price,
      discount_cost: priceInfo.package_discounted_price,
      user_id: tokenRes.id,
    });

    if (resPaymentSummary.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return resPaymentSummary;
    }

    const {
      cost,
      discount_cost: discountCost,
      sale_cost: saleCost,
      transaction_charge: transactionCharge,
      tax,
      total_amount: totalAmount,
      tax_component_list: taxList,
    } = resPaymentSummary.data;

    const subscriber = await AppUser.findOne({
      where: {
        id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!(subscriber && subscriber.dataValues)) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    const trn = await dbContext.transaction();

    try {
      const resCreateSubscription = await Subscription.create(
        {
          entity_type: entity_type,
          entity_record_id: entity_record_id,
          subscribed_by: tokenRes.id,
          subscription_price: cost,
          subscription_discounted_price: discountCost,
          subscription_date: getLocalDate(),
          expiry_date:
            entity_type === ENTITY_TYPE.SubscriptionPackages && priceInfo.expire_in_days
              ? (calculateExpiry(getLocalDate(), priceInfo.expire_in_days) as unknown as Date)
              : null,
          expire_in_days: priceInfo.expire_in_days,
          allow_extension: allow_extension,
          extension_price: allow_extension === '1' ? priceInfo.extension_price : null,
          extension_expire_in_days: allow_extension === '1' ? priceInfo.expire_in_days : null,
          extension_expiry_date:
            allow_extension === '1'
              ? calculateExpiry(
                  calculateExpiry(getLocalDate(), priceInfo.expire_in_days),
                  priceInfo.extension_expire_in_days
                )
              : null,
          subscription_status: SUBSCRIPTION_STATUS.AwaitingConfirmation,
          transaction_charge: transactionCharge,
          tax,
        },
        { transaction: trn }
      );

      if (!resCreateSubscription) {
        await trn.rollback();
        return resUnknownError({ message: failCreateMessage('Subscription') });
      }

      await TaxTransaction.bulkCreate(
        taxList.map(
          (taxComp: { tax_component: TAX_COMPONENT; tax_rate: any; tax_amount: any }) => ({
            ...taxComp,
            entity_type: TAX_TRANSACTION_ENTITY_TYPE.Subscription,
            entity_record_id: resCreateSubscription.dataValues.id,
          })
        ),
        { transaction: trn }
      );

      let entityPaymentType;

      switch (entity_type) {
        case ENTITY_TYPE.LibraryDirectory:
          entityPaymentType = PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory;
          break;
        case ENTITY_TYPE.LibraryContent:
          entityPaymentType = PAYMENT_ENTITY_TYPE_ENUM.LibraryContent;
          break;
        case ENTITY_TYPE.SubscriptionPackages:
          entityPaymentType = PAYMENT_ENTITY_TYPE_ENUM.Subscription;
          break;
        case ENTITY_TYPE.Event:
          entityPaymentType = PAYMENT_ENTITY_TYPE_ENUM.Event;
          break;
        default:
          entityPaymentType = PAYMENT_ENTITY_TYPE_ENUM.Subscription;
          break;
      }

      const resPaymentOrder = await generatePaymentOrder(
        {
          amount: totalAmount,
          entity_origin_id: entity_record_id,
          currency: DEFAULT_PAYMENT_CURRENCY,
          entity_record_id: resCreateSubscription.dataValues.id,
          entity_type: entityPaymentType,
          user_id: tokenRes.id,
        },
        trn
      );

      if (resPaymentOrder.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        await trn.rollback();
        return resPaymentOrder;
      }

      const encryptRes = await clientEncryptData(
        subscriber.dataValues.username,
        req.headers?.['x-cck']
      );

      if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return encryptRes;
      }

      await trn.commit();
      return resSuccess({
        data: {
          order_id: resPaymentOrder.data.id,
          currency: DEFAULT_PAYMENT_CURRENCY,
          amount: totalAmount * 100,
          description: PAYMENT_DESCRIPTION.Subscription,
          contact_number: encryptRes.data,
        },
      });
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

export const getAllSubscriptions = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { type } = req.query;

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

    const whereClause = [
      {
        subscribed_by: tokenRes.id,
        subscription_status: SUBSCRIPTION_STATUS.SubscriptionConfirmed,
      },
      type === 'ev' ? { entity_type: ENTITY_TYPE.Event } : {},
      type === 'lb'
        ? { entity_type: [ENTITY_TYPE.LibraryContent, ENTITY_TYPE.LibraryDirectory] }
        : {},
      type === 'sp' ? { entity_type: ENTITY_TYPE.SubscriptionPackages } : {},
    ];

    const totalItems = await (<any>Subscription.count(<any>{
      where: whereClause,
    }));

    data.totalItems = Number(totalItems);

    const findPaymentTransactions = await Subscription.findAll({
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [
        [data.sortBy, data.orderBy],
        [Sequelize.literal('CASE WHEN "expiry_date" > CURRENT_DATE THEN 1 ELSE 2 END'), 'ASC'],
        [Sequelize.literal('expiry_date'), 'ASC'],
      ],
      where: whereClause,
      attributes: [
        'id',
        'subscription_date',
        'expiry_date',
        'subscription_price',
        'subscription_discounted_price',
        'entity_type',
        'entity_record_id',
        [
          Sequelize.literal(`
            CASE
              WHEN entity_type = ${ENTITY_TYPE.SubscriptionPackages} THEN '${ENTITY_TYPE_LABEL.SubscriptionPackages}'
              WHEN entity_type = ${ENTITY_TYPE.LibraryDirectory} THEN '${ENTITY_TYPE_LABEL.LibraryDirectory}'
              WHEN entity_type = ${ENTITY_TYPE.LibraryContent} THEN '${ENTITY_TYPE_LABEL.LibraryContent}'
              WHEN entity_type = ${ENTITY_TYPE.Event} THEN '${ENTITY_TYPE_LABEL.Event}'
            END
          `),
          'entity_type_label',
        ],
        [
          Sequelize.literal(`CASE
            WHEN entity_type = ${ENTITY_TYPE.Event} THEN (SELECT title FROM events WHERE events.id = subscriptions.entity_record_id)
            WHEN entity_type = ${ENTITY_TYPE.SubscriptionPackages} THEN (SELECT package_title FROM subscription_packages WHERE subscription_packages.id = subscriptions.entity_record_id)
            WHEN entity_type = ${ENTITY_TYPE.LibraryDirectory} THEN (SELECT directory_name FROM library_directories WHERE library_directories.id = subscriptions.entity_record_id)
            WHEN entity_type = ${ENTITY_TYPE.LibraryContent} THEN (SELECT title FROM library_content WHERE library_content.id = subscriptions.entity_record_id)
            ELSE NULL
            END
          `),
          'entity_name',
        ],
        'transaction_charge',
        'tax',
      ],
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findPaymentTransactions },
    });
  } catch (e) {
    throw e;
  }
};
