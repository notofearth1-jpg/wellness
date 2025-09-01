import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

export interface IRpxContact {
  id: string;
  entity: string;
  name: string;
  contact: string;
  email: string;
  type: string;
  reference_id: string;
  batch_id: null;
  active: boolean;
  notes: { [key: string]: string };
  created_at: number;
}

export interface IRpxContactFailure {
  error: {
    code: string;
    description: string;
    source: string;
    step: null;
    reason: string;
    metadata: {};
    field: string;
  };
}

export interface IRpxFundAccount {
  id: string;
  entity: string;
  contact_id: string;
  account_type: string;
  bank_account: {
    ifsc: string;
    bank_name: string;
    name: string;
    account_number: string;
    notes: [];
  };
  active: boolean;
  batch_id: null;
  created_at: number;
}

interface ITrainerBankInfo {
  id: number;
  user_id: number;
  trainer_id: number;
  beneficiary_name: string;
  beneficiary_account_number: string;
  ifsc_code: string;
  pan_number: string;
  is_active: string;
  rpx_contact_id: string;
  rpx_fund_account_id: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerBankInfoAttributes extends Optional<ITrainerBankInfo, 'id'> {}

export interface ITrainerBankInfoInstance
  extends Model<ITrainerBankInfo, ITrainerBankInfoAttributes>,
    ITrainerBankInfo {}

const TrainerBankInfo = sequelize.define<ITrainerBankInfoInstance>('trainer_bank_info', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: INTEGER,
  },
  trainer_id: {
    type: INTEGER,
  },
  beneficiary_name: {
    type: STRING,
  },
  beneficiary_account_number: {
    type: STRING,
  },
  ifsc_code: {
    type: STRING,
  },
  pan_number: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  rpx_contact_id: {
    type: STRING,
  },
  rpx_fund_account_id: {
    type: STRING,
  },
  created_by: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_by: {
    type: INTEGER,
  },
  modified_date: {
    type: DATE,
  },
});

TrainerBankInfo.belongsTo(AppUser, { foreignKey: 'user_id', as: 'app_users' });

export default TrainerBankInfo;
