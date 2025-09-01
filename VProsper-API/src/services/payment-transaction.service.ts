import { Includeable, Op, Sequelize, WhereOptions } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  BOOKING_STATUS,
  ENTITY_TYPE,
  PAYMENT_ENTITY_TYPE_ENUM,
  PAYMENT_ENTITY_TYPE_LABEL_ENUM,
  PAYOUT_PAYMENT_STATUS,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_TRANSACTION_STATUS_LABEL,
  PAYMENT_TRANSACTION_TYPE,
  PAYMENT_TRANSACTION_TYPE_LABEL,
  STATIC_ROLE,
  PAYOUT_MODE,
  PAYOUT_TRANSACTION_PURPOSE,
  PAYOUT_PAYMENT_METHOD,
} from '../utils/app-enumeration';
import {
  clientDecryptData,
  getLocalDate,
  prepareMessageFromParams,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import PaymentTransaction from '../model/payment-transaction.model';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  DUPLICATE_VALUE_ERROR_MESSAGE,
  ET_MUST_BE,
  FROM_DATE_GREATER,
  FROM_DATE_LESS,
  INVALID_PAYMENT_STATUS,
  PAYMENT_DUE_AMOUNT_NOT_MATCH,
  PAYOUT_SUCCESS,
  RequireMessage,
  TO_DATE_LESS,
  TS_MUST_BE,
  TT_MUST_BE,
  UNKNOWN_ERROR_TRY_AGAIN,
  duplicateMessage,
  failCreateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { Request } from 'express';
import Booking, { IBooking, IBookingInstance } from '../model/booking.model';
import RevenueSplitDetails from '../model/revenue-split-details.model';
import RevenueSplitHeader from '../model/revenue-split-header.model';
import Service from '../model/service.model';
import TrainerBankInfo from '../model/trainer-bank-info.model';
import {
  DEFAULT_PAYMENT_CURRENCY,
  RPX_API_ENDPOINT_PAYOUT,
  RPX_CUSTOMER_IDENTIFIER,
} from '../config/env.var';
import TrainerInformation from '../model/trainer-information.model';
import { rpxAPIServiceMaker } from './trainer.service';
import dbContext from '../config/dbContext';
import {
  payoutInitializationFailedAdminEmail,
  payoutInitiatedAdminEmail,
} from './email-notification.service';
import { sendEmailForPayout } from './payment.service';
import { PAYOUT_MODE_LABEL, PAYOUT_PAYMENT_STATUS_LABEL } from '../utils/app-constants';
import { bookingEndDateLiteral } from './booking.service';
import IntervalUnitTypes from '../model/interval-unit-types.model';

interface ITrainerPaymentDue extends IBookingInstance {
  dataValues: {
    trainer_id: number;
    trainer_name: string;
    from_date: string;
    to_date: string;
    bookings: {
      id: number;
      amount: number;
      split_amount: number;
      revenue_split_percentage: number;
    }[];
    total_amount: number;
    rpx_fund_account_id: string;
    ti_id: number;
    total_payable: number;
    tds_amount: number;
  } & Omit<IBookingInstance, 'dataValues'>;
}

interface ITrainerPayoutToBankAccount {
  account_number: string;
  fund_account_id: string;
  amount: number;
  currency: string;
  mode: string;
  purpose: string;
}

interface IPayoutInProcessMail {
  trainerPayoutList: { trainer_name: string; from_date: string; to_date: string; amount: number }[];
}

interface IPayoutFailedMail {
  trainerPayoutList: {
    trainer_name: string;
    from_date: string;
    to_date: string;
    amount: number;
    error_message: string;
  }[];
}

const entityTypeLabelLiteral = (statusFieldName: string) =>
  Sequelize.literal(
    `CASE ${statusFieldName} 
      WHEN '${PAYMENT_ENTITY_TYPE_ENUM.Booking}' THEN '${PAYMENT_ENTITY_TYPE_LABEL_ENUM.Booking}' 
      WHEN '${PAYMENT_ENTITY_TYPE_ENUM.LibraryContent}' THEN '${PAYMENT_ENTITY_TYPE_LABEL_ENUM.LibraryContent}'
      WHEN '${PAYMENT_ENTITY_TYPE_ENUM.Subscription}' THEN '${PAYMENT_ENTITY_TYPE_LABEL_ENUM.Subscription}'
      WHEN '${PAYMENT_ENTITY_TYPE_ENUM.Event}' THEN '${PAYMENT_ENTITY_TYPE_LABEL_ENUM.Event}'
      WHEN '${PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory}' THEN '${PAYMENT_ENTITY_TYPE_LABEL_ENUM.LibraryDirectory}'
      ELSE 'Unknown' 
    END`
  );

const transactionTypeLabelLiteral = (statusFieldName: string) =>
  Sequelize.literal(
    `CASE ${statusFieldName} 
      WHEN '${PAYMENT_TRANSACTION_TYPE.Credit}' THEN '${PAYMENT_TRANSACTION_TYPE_LABEL.Credit}' 
      WHEN '${PAYMENT_TRANSACTION_TYPE.Debit}' THEN '${PAYMENT_TRANSACTION_TYPE_LABEL.Debit}'
      ELSE 'Unknown' 
    END`
  );

const paymentTransactionStatusLabelLiteral = (statusFieldName: string) =>
  Sequelize.literal(
    `CASE ${statusFieldName} 
        WHEN '${PAYMENT_TRANSACTION_STATUS.Initiated}' THEN '${PAYMENT_TRANSACTION_STATUS_LABEL.Initiated}' 
        WHEN '${PAYMENT_TRANSACTION_STATUS.Captured}' THEN '${PAYMENT_TRANSACTION_STATUS_LABEL.Captured}'
        WHEN '${PAYMENT_TRANSACTION_STATUS.Refunded}' THEN '${PAYMENT_TRANSACTION_STATUS_LABEL.Refunded}'
        WHEN '${PAYMENT_TRANSACTION_STATUS.Failed}' THEN '${PAYMENT_TRANSACTION_STATUS_LABEL.Failed}'
        ELSE 'Unknown' 
      END`
  );

const entityTitleLiteral = Sequelize.literal(`CASE
      WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Event}' THEN (SELECT title FROM events WHERE events.id = payment_transactions.entity_origin_id)
      WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Booking}' THEN (SELECT service_title FROM services WHERE services.id = payment_transactions.entity_origin_id)
      WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Subscription}' THEN (SELECT package_title FROM subscription_packages WHERE subscription_packages.id = payment_transactions.entity_origin_id)
      WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory}' THEN (SELECT directory_name FROM library_directories WHERE library_directories.id = payment_transactions.entity_origin_id)
      WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.LibraryContent}' THEN (SELECT title FROM library_content WHERE library_content.id = payment_transactions.entity_origin_id)
      ELSE NULL
    END`);

const inProcessingBookingIdsLiteral = Sequelize.literal(`
    (SELECT RSD.booking_id FROM revenue_split_details AS RSD
      LEFT OUTER JOIN revenue_split_header AS RSH ON RSH.id=RSD.rev_split_header_id
      WHERE RSD.booking_id="bookings"."id" 
        AND RSH.payment_status IN (
          '${PAYOUT_PAYMENT_STATUS.queued}', '${PAYOUT_PAYMENT_STATUS.pending}'
          , '${PAYOUT_PAYMENT_STATUS.processing}', '${PAYOUT_PAYMENT_STATUS.processed}'
          )
      )`);

const payoutPaymentStatusLiteral = (fieldName: string) =>
  Sequelize.literal(
    `CASE ${fieldName} 
      WHEN '${PAYOUT_PAYMENT_STATUS.queued}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.queued]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.pending}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.pending]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.rejected}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.rejected]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.processing}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.processing]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.processed}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.processed]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.cancelled}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.cancelled]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.reversed}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.reversed]
    }'
      WHEN '${PAYOUT_PAYMENT_STATUS.failed}' THEN '${
      PAYOUT_PAYMENT_STATUS_LABEL[PAYOUT_PAYMENT_STATUS.failed]
    }'
      ELSE 'Unknown' 
      END`
  );

const payoutModeLiteral = (fieldName: string) =>
  Sequelize.literal(
    `CASE ${fieldName} 
      WHEN '${PAYOUT_MODE.NEFT}' THEN '${PAYOUT_MODE_LABEL[PAYOUT_MODE.NEFT]}'
      WHEN '${PAYOUT_MODE.RTGS}' THEN '${PAYOUT_MODE_LABEL[PAYOUT_MODE.RTGS]}'
      WHEN '${PAYOUT_MODE.card}' THEN '${PAYOUT_MODE_LABEL[PAYOUT_MODE.card]}'
      ELSE 'Unknown' 
      END`
  );

export const getAllTransaction = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { tt, fd, td, et, search, ts } = req.query;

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

    if (
      et &&
      ![
        PAYMENT_ENTITY_TYPE_ENUM.Booking,
        PAYMENT_ENTITY_TYPE_ENUM.LibraryContent,
        PAYMENT_ENTITY_TYPE_ENUM.Subscription,
        PAYMENT_ENTITY_TYPE_ENUM.Event,
        PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory,
      ].includes(et)
    ) {
      return resError({
        message: ET_MUST_BE,
      });
    }

    if (
      ts &&
      ![
        PAYMENT_TRANSACTION_STATUS.Initiated,
        PAYMENT_TRANSACTION_STATUS.Captured,
        PAYMENT_TRANSACTION_STATUS.Refunded,
        PAYMENT_TRANSACTION_STATUS.Failed,
      ].includes(Number(ts))
    ) {
      return resError({
        message: TS_MUST_BE,
      });
    }

    if (tt && ![PAYMENT_TRANSACTION_TYPE.Credit, PAYMENT_TRANSACTION_TYPE.Debit].includes(tt)) {
      return resError({
        message: TT_MUST_BE,
      });
    }

    // Check if fromDate is provided and greater than today's date
    if (fd && new Date(fd) > getLocalDate()) {
      return resError({
        message: FROM_DATE_LESS,
      });
    }

    // Check if toDate is provided and greater than today's date
    if (td && new Date(td) > getLocalDate()) {
      return resError({
        message: TO_DATE_LESS,
      });
    }

    // Validate fromDate and toDate scenarios
    if (fd && td && fd > td) {
      return resError({
        message: FROM_DATE_GREATER,
      });
    }

    const whereClause = [
      tokenRes?.role_id !== STATIC_ROLE.SuperAdmin ? { user_id: tokenRes.id } : {},
      tt ? { transaction_type: tt } : {},
      et ? { entity_type: et } : {},
      ts ? { payment_transaction_status: ts } : {},

      fd
        ? {
            transaction_initiate_date: { [Op.gte]: fd + 'T00:00:00' },
          }
        : {},
      td
        ? {
            transaction_initiate_date: { [Op.lte]: td + 'T23:59:59' },
          }
        : {},
      search
        ? Sequelize.where(entityTitleLiteral, {
            [Op.iLike]: `%${sanitizeSearchText(search)}%`,
          })
        : {},
    ];

    const totalItems = await (<any>PaymentTransaction.count(<any>{
      where: whereClause,
    }));

    data.totalItems = Number(totalItems);

    const findPaymentTransactions = await PaymentTransaction.findAll({
      include: [
        {
          model: AppUser,
          attributes: [],
          as: 'user',
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: whereClause,
      attributes: [
        'id',
        'user_id',
        'transaction_initiate_date',
        'transaction_amount',
        'transaction_currency',
        'entity_type',
        [entityTypeLabelLiteral('entity_type'), 'entity_type_label'],
        [transactionTypeLabelLiteral('transaction_type'), 'transaction_type'],
        [Sequelize.literal('"user->user_information"."full_name"'), 'full_name'],
        [entityTitleLiteral, 'service_title'],
        'payment_transaction_status',
        [
          paymentTransactionStatusLabelLiteral('payment_transaction_status'),
          'payment_transaction_status_label',
        ],
        'payment_failed_reason',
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

export const getTransactionById = async (req: any) => {
  try {
    const transactionId = req.params.id;

    if (!transactionId) {
      return resError({
        message: RequireMessage('Transaction Id'),
      });
    }

    const transaction = await PaymentTransaction.findOne({
      include: [
        {
          model: AppUser,
          attributes: [],
          as: 'user',
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'user_id',
        'entity_type',
        'transaction_initiate_date',
        'transaction_amount',
        'transaction_currency',
        'pg_order_id',
        'payment_captured_date',
        'payment_method',
        [entityTypeLabelLiteral('entity_type'), 'entity_type_label'],
        [transactionTypeLabelLiteral('transaction_type'), 'transaction_type'],
        [Sequelize.literal('"user->user_information"."full_name"'), 'full_name'],
        [
          Sequelize.literal(`CASE
            WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Event}' THEN (SELECT title FROM events WHERE events.id = payment_transactions.entity_origin_id)
            WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Booking}' THEN (SELECT service_title FROM services WHERE services.id = payment_transactions.entity_origin_id)
            WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.Subscription}' THEN (SELECT package_title FROM subscription_packages WHERE subscription_packages.id = payment_transactions.entity_origin_id)
            WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.LibraryDirectory}' THEN (SELECT directory_name FROM library_directories WHERE library_directories.id = payment_transactions.entity_origin_id)
            WHEN entity_type = '${PAYMENT_ENTITY_TYPE_ENUM.LibraryContent}' THEN (SELECT title FROM library_content WHERE library_content.id = payment_transactions.entity_origin_id)
            ELSE NULL
            END
          `),
          'service_title',
        ],
        'payment_transaction_status',
        [
          paymentTransactionStatusLabelLiteral('payment_transaction_status'),
          'payment_transaction_status_label',
        ],
        'payment_failed_reason',
      ],
      where: {
        id: transactionId,
      },
    });

    if (!transaction) {
      return resNotFound({ message: notFoundMessage('Transaction') });
    }

    return resSuccess({ data: transaction });
  } catch (error) {
    throw error;
  }
};

const paymentAmountStr = `SUM(ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) * (bookings.revenue_split_percentage/100),2))`;

export const getAllPaymentDue = async (req: Request) => {
  try {
    const { perPageRows, currentPage, orderBy, sortBy } = req.query;
    const trainerName = req.query.trainerName as string;
    const data = {
      currentPage: !currentPage ? 1 : Number(currentPage),
      perPageRows: !perPageRows ? 10 : Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'from_date',
    };

    const paymentDueWhereClause = [
      trainerName
        ? Sequelize.where(Sequelize.col('trainer_ui.full_name'), {
            [Op.iLike]: `%${sanitizeSearchText(trainerName)}%`,
          })
        : {},
      {
        trainer_id: { [Op.not]: null },
        booking_status: BOOKING_STATUS.BookingConfirmed,
        paid_to_trainer: '0',
        service_cost: { [Op.gt]: 0 },
        id: {
          [Op.notIn]: inProcessingBookingIdsLiteral,
        },
      },
      Sequelize.where(Sequelize.literal(`NOW() - INTERVAL '1 days'`), {
        [Op.gt]: bookingEndDateLiteral,
      }),
    ];

    const paymentDueInclude: Includeable[] = [
      {
        model: UserInformation,
        as: 'trainer_ui',
        attributes: [],
      },
      {
        model: Service,
        attributes: [],
        as: 'service',
        include: [
          {
            model: IntervalUnitTypes,
            attributes: [],
            as: 'interval_unit_types',
          },
        ],
      },
    ];

    const totalItems = await Booking.count({
      where: paymentDueWhereClause,
      include: paymentDueInclude,
      group: ['bookings.trainer_id', 'trainer_ui.full_name'],
    });
    data.totalItems = Number(totalItems.length);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const paymentDue = await Booking.findAll({
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: paymentDueWhereClause,
      include: paymentDueInclude,
      attributes: [
        'trainer_id',
        [Sequelize.literal('trainer_ui.full_name'), 'trainer_name'],
        [Sequelize.fn('min', Sequelize.col('schedule_date')), 'from_date'],
        [Sequelize.fn('max', Sequelize.col('schedule_date')), 'to_date'],
        [Sequelize.literal('COUNT(bookings.id)::integer'), 'no_of_bookings'],
        [Sequelize.literal('COUNT(DISTINCT(session_id))::integer'), 'no_of_sessions'],
        [Sequelize.literal(paymentAmountStr), 'total_amount'],
        [
          Sequelize.literal(
            `ROUND(
              (${paymentAmountStr} * 
                COALESCE((
                  SELECT rate FROM tds_rates 
                    where tds_rates.amount <= ${paymentAmountStr} and deleted='0'
                    order by tds_rates.amount desc 
                    limit 1
                  ), 
                  0)
              )/100,
            2)`
          ),
          'tds_amount',
        ],
        [
          Sequelize.literal(
            `ROUND(${paymentAmountStr} - 
              ROUND(
                (${paymentAmountStr} * 
                  COALESCE((
                    SELECT rate FROM tds_rates 
                      where tds_rates.amount <= ${paymentAmountStr} and deleted='0'
                      order by tds_rates.amount desc 
                      limit 1
                    ), 
                    0)
                )/100,
              2),
            2)`
          ),
          'total_payable',
        ],
      ],
      group: ['bookings.trainer_id', 'trainer_ui.full_name'],
    });

    return resSuccess({ data: { pagination: data, item: paymentDue } });
  } catch (e) {
    throw e;
  }
};

export const getPaymentDueSummary = async (req: Request) => {
  try {
    const trainerId = await clientDecryptData(
      req.params.trainer_id,
      req.headers?.['x-cck']
    );

    if (trainerId.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return trainerId;
    }

    const { perPageRows, currentPage, orderBy, sortBy, trainerName } = req.query;
    const data = {
      currentPage: !currentPage ? 1 : Number(currentPage),
      perPageRows: !perPageRows ? 10 : Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'booking_date',
    };

    const summaryWhere = [
      {
        trainer_id: trainerId.data,
        booking_status: BOOKING_STATUS.BookingConfirmed,
        service_cost: { [Op.gt]: 0 },
        paid_to_trainer: '0',
        id: {
          [Op.notIn]: inProcessingBookingIdsLiteral,
        },
      },
      Sequelize.where(Sequelize.literal(`NOW() - INTERVAL '1 days'`), {
        [Op.gt]: bookingEndDateLiteral,
      }),
    ];

    const summaryInclude = [
      {
        model: UserInformation,
        as: 'trainer_ui',
        attributes: [],
      },
      {
        model: UserInformation,
        as: 'user_ui',
        attributes: [],
      },
      {
        model: Service,
        as: 'service',
        attributes: [],
        include: [
          {
            model: IntervalUnitTypes,
            attributes: [],
            as: 'interval_unit_types',
          },
        ],
      },
    ];
    const paymentDueSummaryHeader = await Booking.findAll({
      where: summaryWhere,
      include: summaryInclude,
      attributes: [
        [Sequelize.literal(`'#'`), 'trainer_id'],
        [Sequelize.literal('trainer_ui.full_name'), 'trainer_name'],
        [
          Sequelize.literal(
            'SUM(ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) * (bookings.revenue_split_percentage/100),2))'
          ),
          'total_amount',
        ],
      ],
      group: ['bookings.trainer_id', 'trainer_ui.full_name'],
    });

    if (paymentDueSummaryHeader.length === 0) {
      return resNotFound({ message: notFoundMessage('Payment due summary') });
    }

    const totalItems = await Booking.count({
      where: summaryWhere,
      include: summaryInclude,
    });
    data.totalItems = Number(totalItems);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const paymentDueSummary = await Booking.findAll({
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: summaryWhere,
      include: summaryInclude,
      attributes: [
        'booking_date',
        'booking_number',
        [Sequelize.literal('user_ui.full_name'), 'customer'],
        [Sequelize.literal('service.service_title'), 'service_title'],
        [Sequelize.literal('schedule_date'), 'session_date'],
        [
          Sequelize.literal('COALESCE(bookings.service_discounted_price,bookings.service_cost)'),
          'service_cost',
        ],
        'revenue_split_percentage',
        [
          Sequelize.literal(
            '(ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) * (bookings.revenue_split_percentage/100),2))'
          ),
          'total_amount',
        ],
      ],
    });

    return resSuccess({
      data: {
        header_details: paymentDueSummaryHeader[0],
        item: paymentDueSummary,
        pagination: data,
      },
    });
  } catch (e) {
    throw e;
  }
};

export const generateTrainerPayout = async (req: Request) => {
  try {
    let trainerPayout: {
      trainer_id: number;
      amount: number;
    }[] = req.body.trainer_payout;

    const trainerIds = trainerPayout.map((obj) => obj.trainer_id);
    if (trainerIds.filter((val, index, arr) => arr.indexOf(val) !== index).length > 0) {
      return resBadRequest({
        message: prepareMessageFromParams(DUPLICATE_VALUE_ERROR_MESSAGE, [
          ['field_name', 'Trainer'],
        ]),
      });
    }

    const existingTrainer = await AppUser.findAll({
      where: { id: { [Op.in]: trainerIds } },
    });
    if (existingTrainer.length !== trainerIds.length) {
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    const trainerPaymentDueList = await (<Promise<ITrainerPaymentDue[]>>Booking.findAll({
      where: [
        {
          trainer_id: { [Op.in]: trainerIds },
          booking_status: BOOKING_STATUS.BookingConfirmed,
          paid_to_trainer: '0',
          service_cost: { [Op.gt]: 0 },
          id: {
            [Op.notIn]: inProcessingBookingIdsLiteral,
          },
        },
        Sequelize.where(Sequelize.literal(`NOW() - INTERVAL '1 days'`), {
          [Op.gt]: bookingEndDateLiteral,
        }),
      ],
      include: [
        {
          required: false,
          model: TrainerBankInfo,
          as: 'TBI',
          attributes: [],
          where: { is_active: '1' },
        },
        {
          model: TrainerInformation,
          as: 'TI',
          attributes: [],
        },
        {
          model: UserInformation,
          as: 'trainer_ui',
          attributes: [],
        },
        {
          model: Service,
          attributes: [],
          as: 'service',
          include: [
            {
              model: IntervalUnitTypes,
              attributes: [],
              as: 'interval_unit_types',
            },
          ],
        },
      ],
      attributes: [
        'trainer_id',
        [Sequelize.fn('min', Sequelize.col('bookings.schedule_date')), 'from_date'],
        [Sequelize.fn('max', Sequelize.col('bookings.schedule_date')), 'to_date'],
        [
          Sequelize.literal(
            `json_agg(
              json_build_object(
                'id', bookings.id, 
                'amount', ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) + COALESCE(bookings.tax,0) + COALESCE(bookings.transaction_charge,0) ,2),
                'split_amount', ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) * (bookings.revenue_split_percentage/100) ,2),
                'revenue_split_percentage', bookings.revenue_split_percentage
                )
              )`
          ),
          'bookings',
        ],
        [Sequelize.literal(paymentAmountStr), 'total_amount'],
        [
          Sequelize.literal(
            `ROUND(
              (${paymentAmountStr} * 
                COALESCE((
                  SELECT rate FROM tds_rates 
                    where tds_rates.amount <= ${paymentAmountStr} and deleted='0'
                    order by tds_rates.amount desc 
                    limit 1
                  ), 
                  0)
              )/100,
            2)`
          ),
          'tds_amount',
        ],
        [
          Sequelize.literal(
            `ROUND(${paymentAmountStr} - 
              ROUND(
                (${paymentAmountStr} * 
                  COALESCE((
                    SELECT rate FROM tds_rates 
                      where tds_rates.amount <= ${paymentAmountStr} and deleted='0'
                      order by tds_rates.amount desc 
                      limit 1
                    ), 
                    0)
                )/100,
              2),
            2)`
          ),
          'total_payable',
        ],
        [Sequelize.literal('"TI"."id"'), 'ti_id'],
        [Sequelize.literal('"trainer_ui"."full_name"'), 'trainer_name'],
        [Sequelize.literal('"TBI"."rpx_fund_account_id"'), 'rpx_fund_account_id'],
      ],
      group: ['bookings.trainer_id', 'TBI.id', '"TI"."id"', '"trainer_ui"."full_name"'],
    }));

    for (const { trainer_id: trainerId, amount } of trainerPayout) {
      const paymentDue = trainerPaymentDueList.find(
        (tpd) => tpd.dataValues.trainer_id === trainerId
      );

      if (!paymentDue) {
        return resNotFound({ message: notFoundMessage('Payment due') });
      }

      if (!paymentDue.dataValues.rpx_fund_account_id) {
        return resBadRequest({ message: notFoundMessage('Trainer fund account') });
      }

      if (paymentDue.dataValues.total_payable !== amount) {
        return resBadRequest({ message: PAYMENT_DUE_AMOUNT_NOT_MATCH });
      }
    }

    let trn;
    const payoutInProcess = [];
    const payoutFailed = [];
    let payoutInfo;
    for (const trainerPaymentDue of trainerPaymentDueList) {
      payoutInfo = {
        trainer_name: trainerPaymentDue.dataValues.trainer_name,
        from_date: trainerPaymentDue.dataValues.from_date,
        to_date: trainerPaymentDue.dataValues.to_date,
        amount: trainerPaymentDue.dataValues.total_payable,
      };

      const rpxPayoutPayload = {
        account_number: RPX_CUSTOMER_IDENTIFIER,
        fund_account_id: trainerPaymentDue.dataValues.rpx_fund_account_id,
        amount: parseInt((Number(trainerPaymentDue.dataValues.total_payable) * 100).toFixed(0)),
        currency: DEFAULT_PAYMENT_CURRENCY,
        mode: PAYOUT_MODE.NEFT,
        purpose: PAYOUT_TRANSACTION_PURPOSE.payout,
      };

      trn = await dbContext.transaction();
      try {
        const resRSH = await RevenueSplitHeader.create(
          {
            trainer_user_id: trainerPaymentDue.dataValues.trainer_id,
            trainer_id: trainerPaymentDue.dataValues.ti_id,
            payment_date: getLocalDate(),
            amount_paid: trainerPaymentDue.dataValues.total_payable,
            payment_method: PAYOUT_PAYMENT_METHOD.online,
            fund_account_id: rpxPayoutPayload.fund_account_id,
            currency: rpxPayoutPayload.currency,
            payment_status: PAYOUT_PAYMENT_STATUS.queued,
            payment_mode: rpxPayoutPayload.mode,
            transaction_purpose: rpxPayoutPayload.purpose,
            tds_amount: trainerPaymentDue.dataValues.tds_amount,
            total_amount: trainerPaymentDue.dataValues.total_amount,
          },
          { transaction: trn }
        );

        if (!(resRSH && resRSH.dataValues)) {
          payoutFailed.push({
            ...payoutInfo,
            error_message: failCreateMessage('Revenue split header'),
          });
          await trn.rollback();
          continue;
        }

        await RevenueSplitDetails.bulkCreate(
          trainerPaymentDue.dataValues.bookings.map((bookingToBePaid) => ({
            rev_split_header_id: resRSH.dataValues.id,
            booking_id: bookingToBePaid.id,
            booking_amount: bookingToBePaid.amount,
            split_amount: bookingToBePaid.split_amount,
            revenue_split_percentage: bookingToBePaid.revenue_split_percentage,
          })),
          { transaction: trn }
        );

        const resPayout = await trainerPayoutToBankAccount(rpxPayoutPayload);
        if (resPayout.code !== DEFAULT_STATUS_CODE_SUCCESS) {
          payoutFailed.push({ ...payoutInfo, error_message: resPayout.message });
          await trn.rollback();
          continue;
        }

        await trn.commit();

        try {
          await RevenueSplitHeader.update(
            {
              transaction_ref_no: resPayout.data.id,
              payment_status: PAYOUT_PAYMENT_STATUS.processing,
            },
            { where: { id: resRSH.dataValues.id } }
          );

          payoutInProcess.push(payoutInfo);
        } catch (e) {}
      } catch (e: any) {
        payoutFailed.push({
          ...payoutInfo,
          error_message: e?.message || UNKNOWN_ERROR_TRY_AGAIN,
        });
        await trn.rollback();
        continue;
      }
    }

    if (payoutInProcess.length > 0) {
      sendMailForPayoutProcessing({ trainerPayoutList: payoutInProcess });
    }

    if (payoutFailed.length > 0) {
      sendMailForPayoutFailed({ trainerPayoutList: payoutFailed });
    }
    return resSuccess({
      data: { payout_failed: payoutFailed, payout_in_process: payoutInProcess },
      message: PAYOUT_SUCCESS,
    });
  } catch (e) {
    throw e;
  }
};

export const trainerPayoutToBankAccount = async (payload: ITrainerPayoutToBankAccount) => {
  try {
    const resFundAccount = await rpxAPIServiceMaker({
      url: RPX_API_ENDPOINT_PAYOUT,
      method: 'post',
      data: payload,
    });
    if (resFundAccount.status === DEFAULT_STATUS_CODE_SUCCESS) {
      return resSuccess({ data: resFundAccount.data });
    } else {
      return resError({ data: resFundAccount.data });
    }
  } catch (e: any) {
    if (e?.response?.data?.error) {
      return resError({ data: e?.response?.data, message: e?.response?.data?.error?.description });
    }
    throw e;
  }
};

export const sendMailForPayoutProcessing = async (payload: IPayoutInProcessMail) => {
  try {
    let htmlContent = `<table border=1 width=100%><tr><th>Name</th><th>From Date</th><th>End Date</th><th>Amount (₹)</th></tr><tbody>`;
    for (const trainerPayout of payload.trainerPayoutList) {
      htmlContent += '<tr>';
      htmlContent += `<td>${trainerPayout.trainer_name}</td>`;
      htmlContent += `<td>${trainerPayout.from_date}</td>`;
      htmlContent += `<td>${trainerPayout.to_date}</td>`;
      htmlContent += `<td>${trainerPayout.amount}</td>`;
      htmlContent += '</tr>';
    }
    htmlContent += '</tbody></table>';

    const adminUser = await AppUser.findOne({ where: { role_id: STATIC_ROLE.SuperAdmin } });
    if (adminUser && adminUser.dataValues) {
      await payoutInitiatedAdminEmail({ member_list: htmlContent }, adminUser.dataValues.username);
    }
  } catch (e) {}
};

export const sendMailForPayoutFailed = async (payload: IPayoutFailedMail) => {
  try {
    let htmlContent = `<table border=1 width=100%><tr><th>Name</th><th>From Date</th><th>End Date</th><th>Amount (₹)</th><th>Error</th></tr><tbody>`;
    for (const trainerPayout of payload.trainerPayoutList) {
      htmlContent += '<tr>';
      htmlContent += `<td>${trainerPayout.trainer_name}</td>`;
      htmlContent += `<td>${trainerPayout.from_date}</td>`;
      htmlContent += `<td>${trainerPayout.to_date}</td>`;
      htmlContent += `<td>${trainerPayout.amount}</td>`;
      htmlContent += `<td>${JSON.stringify(trainerPayout.error_message).slice(1, -1)}</td>`;
      htmlContent += '</tr>';
    }
    htmlContent += '</tbody></table>';
    const adminUser = await AppUser.findOne({ where: { role_id: STATIC_ROLE.SuperAdmin } });
    if (adminUser && adminUser.dataValues) {
      await payoutInitializationFailedAdminEmail(
        { member_list: htmlContent },
        adminUser.dataValues.username
      );
    }
  } catch (e) {}
};

export const getPayoutHistory = async (req: Request) => {
  try {
    const { perPageRows, currentPage, orderBy, sortBy } = req.query;
    const trainerName = req.query.trainerName as string;
    const fromDate = req.query.fromDate as string;
    const toDate = req.query.toDate as string;
    const paymentStatus = req.query.paymentStatus as PAYOUT_PAYMENT_STATUS;
    const data = {
      currentPage: !currentPage ? 1 : Number(currentPage),
      perPageRows: !perPageRows ? 10 : Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'id',
    };

    if (fromDate && new Date(fromDate) > getLocalDate()) {
      return resError({
        message: FROM_DATE_LESS,
      });
    }

    if (toDate && new Date(toDate) > getLocalDate()) {
      return resError({
        message: TO_DATE_LESS,
      });
    }

    if (fromDate && toDate && fromDate > toDate) {
      return resError({
        message: FROM_DATE_GREATER,
      });
    }

    if (paymentStatus) {
      if (
        ![
          PAYOUT_PAYMENT_STATUS.queued,
          PAYOUT_PAYMENT_STATUS.pending,
          PAYOUT_PAYMENT_STATUS.rejected,
          PAYOUT_PAYMENT_STATUS.processing,
          PAYOUT_PAYMENT_STATUS.processed,
          PAYOUT_PAYMENT_STATUS.cancelled,
          PAYOUT_PAYMENT_STATUS.reversed,
          PAYOUT_PAYMENT_STATUS.failed,
        ].includes(paymentStatus)
      ) {
        return resBadRequest({ message: INVALID_PAYMENT_STATUS });
      }
    }

    const rshWhereClause: WhereOptions = [
      paymentStatus ? { payment_status: paymentStatus } : {},
      trainerName
        ? Sequelize.where(Sequelize.col('trainer_ui.full_name'), {
            [Op.iLike]: `%${sanitizeSearchText(trainerName)}%`,
          })
        : {},
      fromDate ? { payment_date: { [Op.gte]: fromDate + 'T00:00:00' } } : {},
      toDate ? { payment_date: { [Op.lte]: toDate + 'T23:59:59' } } : {},
    ];

    const rshIncludeClause = [
      {
        model: RevenueSplitDetails,
        as: 'RSD',
        attributes: [],
        include: [
          {
            model: Booking,
            as: 'bookings',
            attributes: [],
          },
        ],
      },
      {
        model: UserInformation,
        as: 'trainer_ui',
        attributes: [],
      },
    ];

    const totalItems = await RevenueSplitHeader.count({
      where: rshWhereClause,
      include: rshIncludeClause,
      group: ['revenue_split_header.id', 'trainer_ui.full_name'],
    });
    data.totalItems = Number(totalItems.length);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const paymentHistory = await RevenueSplitHeader.findAll({
      subQuery: false,
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: rshWhereClause,
      include: rshIncludeClause,
      attributes: [
        'id',
        'payment_date',
        'amount_paid',
        'failure_reason',
        [payoutPaymentStatusLiteral('payment_status'), 'payment_status'],
        [payoutModeLiteral('payment_mode'), 'payment_mode'],
        [Sequelize.literal('"trainer_ui"."full_name"'), 'trainer_name'],
        [Sequelize.literal('MIN("RSD->bookings"."schedule_date")'), 'from_date'],
        [Sequelize.literal('MAX("RSD->bookings"."schedule_date")'), 'to_date'],
        [Sequelize.literal('COUNT("RSD->bookings"."id")::INTEGER'), 'no_of_bookings'],
        [
          Sequelize.literal('COUNT(DISTINCT("RSD->bookings"."session_id"))::INTEGER'),
          'no_of_sessions',
        ],
        'tds_amount',
        'total_amount',
      ],
      group: ['revenue_split_header.id', 'trainer_ui.full_name'],
    });

    return resSuccess({ data: { item: paymentHistory, pagination: data } });
  } catch (e) {
    throw e;
  }
};

export const getPayoutHistoryDetails = async (req: Request) => {
  try {
    const payoutDetailsHeader = await RevenueSplitHeader.findOne({
      where: {
        id: req.params.rsh_id,
      },
      include: [
        {
          model: RevenueSplitDetails,
          as: 'RSD',
          attributes: [],
          include: [
            {
              model: Booking,
              as: 'bookings',
              attributes: [],
            },
          ],
        },
        {
          model: UserInformation,
          as: 'trainer_ui',
          attributes: [],
        },
      ],
      attributes: [
        'id',
        'payment_date',
        'amount_paid',
        'failure_reason',
        [payoutPaymentStatusLiteral('payment_status'), 'payment_status'],
        [payoutModeLiteral('payment_mode'), 'payment_mode'],
        [Sequelize.literal(`'#'`), 'trainer_id'],
        [Sequelize.literal('"trainer_ui"."full_name"'), 'trainer_name'],
        [Sequelize.literal('MIN("RSD->bookings"."schedule_date")'), 'from_date'],
        [Sequelize.literal('MAX("RSD->bookings"."schedule_date")'), 'to_date'],
        [Sequelize.literal('COUNT("RSD->bookings"."id")::INTEGER'), 'no_of_bookings'],
        [
          Sequelize.literal('COUNT(DISTINCT("RSD->bookings"."session_id"))::INTEGER'),
          'no_of_sessions',
        ],
      ],
      group: ['revenue_split_header.id', 'trainer_ui.full_name'],
    });

    if (!(payoutDetailsHeader && payoutDetailsHeader.dataValues)) {
      return resNotFound({ message: notFoundMessage('Payout details') });
    }

    const { perPageRows, currentPage, orderBy, sortBy } = req.query;
    const data = {
      currentPage: !currentPage ? 1 : Number(currentPage),
      perPageRows: !perPageRows ? 10 : Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? (orderBy as string) : 'DESC',
      sortBy: sortBy ? (sortBy as string) : 'booking_date',
    };

    const totalItems = await RevenueSplitDetails.count({
      include: [
        {
          model: RevenueSplitHeader,
          as: 'RSH',
          attributes: [],
          where: { id: payoutDetailsHeader.dataValues.id },
        },
      ],
    });
    data.totalItems = Number(totalItems);
    data.totalPages = Math.ceil(data.totalItems / Number(data.perPageRows));

    const payoutDueDetails = await RevenueSplitDetails.findAll({
      limit: data.perPageRows * 1,
      offset: (data.currentPage - 1) * data.perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      include: [
        {
          model: RevenueSplitHeader,
          as: 'RSH',
          attributes: [],
          where: { id: payoutDetailsHeader.dataValues.id },
        },
        {
          model: Booking,
          as: 'bookings',
          attributes: [],
          include: [
            { model: UserInformation, as: 'user_ui', attributes: [] },
            { model: Service, as: 'service', attributes: [] },
          ],
        },
      ],
      attributes: [
        [Sequelize.literal('bookings.booking_date'), 'booking_date'],
        [Sequelize.literal('bookings.booking_number'), 'booking_number'],
        [Sequelize.literal('"bookings->user_ui"."full_name"'), 'customer'],
        [Sequelize.literal('"bookings->service"."service_title"'), 'service_title'],
        [Sequelize.literal('bookings.schedule_date'), 'session_date'],
        [
          Sequelize.literal('COALESCE(bookings.service_discounted_price,bookings.service_cost)'),
          'service_cost',
        ],
        [Sequelize.literal('bookings.revenue_split_percentage'), 'revenue_split_percentage'],
        [
          Sequelize.literal(
            '(ROUND(COALESCE(bookings.service_discounted_price,bookings.service_cost) * (bookings.revenue_split_percentage/100),2))'
          ),
          'total_amount',
        ],
      ],
    });

    return resSuccess({
      data: { header_details: payoutDetailsHeader, item: payoutDueDetails, pagination: data },
    });
  } catch (e) {
    throw e;
  }
};
