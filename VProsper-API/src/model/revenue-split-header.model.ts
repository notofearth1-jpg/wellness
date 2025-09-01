import { INTEGER, STRING, Model, Optional, DATE, SMALLINT, NUMBER, DECIMAL } from 'sequelize';
import sequelize from '../config/dbContext';
import {
  PAYOUT_MODE,
  PAYOUT_PAYMENT_METHOD,
  PAYOUT_PAYMENT_STATUS,
  PAYOUT_TRANSACTION_PURPOSE,
} from '../utils/app-enumeration';
import UserInformation from './user-information.model';

interface IRevenueSplitHeader {
  id: number;
  trainer_user_id: number;
  trainer_id: number;
  payment_date: Date;
  amount_paid: number;
  transaction_tax: number | null;
  transaction_ref_no: string | null;
  payment_method: PAYOUT_PAYMENT_METHOD;
  fund_account_id: string;
  currency: string;
  platform_fees: number | null;
  platform_tax: number | null;
  payment_status: PAYOUT_PAYMENT_STATUS;
  payment_mode: PAYOUT_MODE;
  transaction_purpose: PAYOUT_TRANSACTION_PURPOSE;
  failure_reason: string | null;
  tds_amount: number | null;
  total_amount: number | null;
}

interface IRevenueSplitHeaderAttributes extends Optional<IRevenueSplitHeader, 'id'> {}

export interface IRevenueSplitHeaderInstance
  extends Model<IRevenueSplitHeader, IRevenueSplitHeaderAttributes>,
    IRevenueSplitHeader {}

const RevenueSplitHeader = sequelize.define<IRevenueSplitHeaderInstance>('revenue_split_header', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  trainer_user_id: {
    type: INTEGER,
  },
  trainer_id: {
    type: INTEGER,
  },
  payment_date: {
    type: DATE,
  },
  amount_paid: {
    type: NUMBER,
  },
  transaction_tax: {
    type: NUMBER,
  },
  transaction_ref_no: {
    type: STRING,
  },
  payment_method: {
    type: STRING,
  },
  fund_account_id: {
    type: STRING,
  },
  currency: {
    type: STRING,
  },
  platform_fees: {
    type: NUMBER,
  },
  platform_tax: {
    type: NUMBER,
  },
  payment_status: {
    type: STRING,
  },
  payment_mode: {
    type: STRING,
  },
  transaction_purpose: {
    type: STRING,
  },
  failure_reason: {
    type: STRING,
  },
  tds_amount: {
    type: DECIMAL,
  },
  total_amount: {
    type: DECIMAL,
  },
});

RevenueSplitHeader.belongsTo(UserInformation, {
  as: 'trainer_ui',
  foreignKey: 'trainer_user_id',
  targetKey: 'app_user_id',
});

export default RevenueSplitHeader;
