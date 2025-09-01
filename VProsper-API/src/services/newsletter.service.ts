import { Request } from 'express';
import NewsletterSubscription from '../model/newsletter-subscription.model';
import {
  ALREADY_SUBSCRIBE_NEWS_LATTER,
  DEFAULT_STATUS_CODE_SUCCESS,
  RequireMessage,
  SUBSCRIBE_NEWS_LATTER_SUCCESS,
} from '../utils/app-messages';
import {
  clientEncryptData,
  decryptData,
  encryptData,
  getLocalDate,
  resBadRequest,
  resError,
  resSuccess,
  resUnknownError,
} from '../utils/shared-functions';
import { Op, WhereOptions } from 'sequelize';

export const addNewsletterSubscription = async (req: Request) => {
  try {
    const { email } = req.body;
    if (!email) {
      return resBadRequest({ message: RequireMessage('email') });
    }
    const allNewsletterSubscription = await NewsletterSubscription.findAll();
    for (let subscriber of allNewsletterSubscription) {
      if (decryptData(subscriber.dataValues.email) === email) {
        return resError({ message: ALREADY_SUBSCRIBE_NEWS_LATTER });
      }
    }

    const resNewsletterSubscribe = await NewsletterSubscription.create({
      email: encryptData(email),
      subscribed_at: getLocalDate(),
    });

    if (resNewsletterSubscribe && resNewsletterSubscribe.dataValues) {
      return resSuccess({ message: SUBSCRIBE_NEWS_LATTER_SUCCESS });
    }

    return resUnknownError({ data: resNewsletterSubscribe });
  } catch (e) {
    throw e;
  }
};

export const getAllNewsletterSubscription = async (req: Request) => {
  try {
    const { orderBy, sortBy, fromDate, toDate } = req.query;

    let { perPageRows, currentPage } = req.query;
    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    let data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'id',
    };

    const whereClause: WhereOptions = [
      fromDate ? { subscribed_at: { [Op.gte]: fromDate + 'T00:00:00' } } : {},
      toDate ? { subscribed_at: { [Op.lte]: toDate + 'T23:59:59' } } : {},
    ];

    const totalItems = await NewsletterSubscription.count({
      where: whereClause,
    });
    data.totalItems = Number(totalItems);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const newsletterSubscriptionList = await NewsletterSubscription.findAll({
      attributes: ['id', 'email', 'subscribed_at'],
      where: whereClause,
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[data.sortBy, data.orderBy]],
    });

    const decryptedNewsletterList = newsletterSubscriptionList.map((record) => {
      const decryptedEmail = decryptData(record.dataValues.email);

      return {
        ...record.dataValues,
        email: decryptedEmail,
      };
    });

    const encryptRes = await clientEncryptData(
      JSON.stringify({
        pagination: data,
        item: decryptedNewsletterList,
      }),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({
      data: encryptRes.data,
    });
  } catch (e) {
    throw e;
  }
};
