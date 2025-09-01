import { INTEGER, STRING, DATE, SMALLINT, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IAppUser {
  id: number;
  username: string;
  pass: string | null;
  user_status: number;
  role_id: number;
  one_time_pass: string | null;
  resend_otp_count: number;
  otp_rejection_count: number;
  verification_token: string | null;
  last_login_date: Date | null;
  approved_by: number | null;
  approved_date: Date | null;
  is_active: string;
  deleted: string;
  created_by: number | null;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IAppUserAttributes extends Optional<IAppUser, 'id'> {}

export interface AppUserInstance extends Model<IAppUser, IAppUserAttributes>, IAppUser {}

const AppUser = sequelize.define<AppUserInstance>('app_users', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  username: {
    type: STRING,
  },
  pass: {
    type: STRING,
  },
  user_status: {
    type: SMALLINT,
  },
  role_id: {
    type: INTEGER,
  },
  one_time_pass: {
    type: STRING,
  },
  resend_otp_count: {
    type: SMALLINT,
  },
  otp_rejection_count: {
    type: SMALLINT,
  },
  verification_token: {
    type: STRING,
  },
  last_login_date: {
    type: DATE,
  },
  approved_by: {
    type: INTEGER,
  },
  approved_date: {
    type: DATE,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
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
    allowNull: true,
  },
});

AppUser.hasOne(AppUser, { as: 'AP', sourceKey: 'username', foreignKey: 'username' });
export default AppUser;
