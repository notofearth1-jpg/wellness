import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, DECIMAL, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import {
  PAYMENT_ENTITY_TYPE_ENUM,
  PAYMENT_TRANSACTION_STATUS,
  PAYMENT_TRANSACTION_TYPE,
} from '../utils/app-enumeration';
import { Orders } from 'razorpay/dist/types/orders';
import AppUser from './app-user.model';
import Service from './service.model';

interface IPaymentTransaction {
  id: number;
  entity_origin_id: number | null;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
  entity_record_id: number;
  user_id: number;
  transaction_initiate_date: Date;
  transaction_amount: number;
  transaction_currency: string;
  transaction_type: PAYMENT_TRANSACTION_TYPE;
  receipt: string;
  invoice_number: string | null;
  pg_order_id: Orders.RazorpayOrder['id'];
  pg_account_id: string | null;
  pg_payment_entity_id: string | null;
  pg_event_id: string | null;
  pg_signature: string | null;
  payment_captured_date: Date | null;
  payment_method: string | null;
  payment_method_source: string | null;
  card_last_four_digits: string | null;
  card_expiry: string | null;
  acquirer_data: Object | null;
  cancellation_charge: number | null;
  original_payment_transaction_id: number | null;
  refunded_by: number | null;
  ip_address: string | null;
  payment_transaction_status: PAYMENT_TRANSACTION_STATUS;
  payment_failed_reason: string | null;
  is_failed_by_job: '1' | '0' | null;
}

interface IPaymentTransactionAttributes extends Optional<IPaymentTransaction, 'id'> {}

export interface IPaymentTransactionInstance
  extends Model<IPaymentTransaction, IPaymentTransactionAttributes>,
    IPaymentTransaction {}

const PaymentTransaction = sequelize.define<IPaymentTransactionInstance>('payment_transactions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  entity_record_id: {
    type: INTEGER,
  },
  entity_origin_id: {
    type: INTEGER,
  },
  entity_type: {
    type: STRING,
  },
  user_id: {
    type: INTEGER,
  },
  transaction_initiate_date: {
    type: DATE,
  },
  transaction_amount: {
    type: DECIMAL,
  },
  transaction_currency: {
    type: STRING,
  },
  transaction_type: {
    type: STRING,
  },
  receipt: {
    type: STRING,
  },
  invoice_number: {
    type: STRING,
  },
  pg_order_id: {
    type: STRING,
  },
  pg_account_id: {
    type: STRING,
  },
  pg_payment_entity_id: {
    type: STRING,
  },
  pg_event_id: {
    type: STRING,
  },
  pg_signature: {
    type: STRING,
  },
  payment_captured_date: {
    type: DATE,
  },
  payment_method: {
    type: STRING,
  },
  payment_method_source: {
    type: STRING,
  },
  card_last_four_digits: {
    type: STRING,
  },
  card_expiry: {
    type: STRING,
  },
  acquirer_data: {
    type: JSON,
  },
  cancellation_charge: {
    type: DECIMAL,
  },
  original_payment_transaction_id: {
    type: INTEGER,
  },
  refunded_by: {
    type: INTEGER,
  },
  ip_address: {
    type: STRING,
  },
  payment_transaction_status: {
    type: SMALLINT,
  },
  payment_failed_reason: {
    type: STRING,
  },
  is_failed_by_job: {
    type: STRING,
  },
});

PaymentTransaction.belongsTo(AppUser, { foreignKey: 'user_id', as: 'user' });

export default PaymentTransaction;
