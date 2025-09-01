import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, INET } from 'sequelize';

import sequelize from '../config/dbContext';
import Service from './service.model';
import AppUser from './app-user.model';
import Booking from './booking.model';
import UserInformation from './user-information.model';

export interface ISession {
  id: number;
  schedule_date: string;
  session_start_time: string;
  session_end_time: string;
  session_code: string | null;
  session_pwd: string | null;
  join_url: string | null;
  service_id: number;
  trainer_id: number;
  actual_session_start_time: Date | null;
  actual_session_end_time: Date | null;
  session_notes: string | null;
  deleted: string;
  created_by: number | null;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
  is_peer_to_peer: '0' | '1';
  is_gender_specific: '0' | '1';
  service_duration: number;
  session_duration: number;
  is_offline: '0' | '1';
}

interface ISessionAttributes extends Optional<ISession, 'id'> {}

export interface ISessionInstance extends Model<ISession, ISessionAttributes>, ISession {}

const Session = sequelize.define<ISessionInstance>('sessions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  schedule_date: {
    type: STRING,
  },
  session_start_time: {
    type: STRING,
  },
  session_end_time: {
    type: STRING,
  },
  session_code: {
    type: STRING,
  },
  session_pwd: {
    type: STRING,
  },
  join_url: {
    type: STRING,
  },
  service_id: {
    type: STRING,
  },
  trainer_id: {
    type: STRING,
  },
  actual_session_start_time: {
    type: DATE,
  },
  actual_session_end_time: {
    type: DATE,
  },
  session_notes: {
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
  },
  is_peer_to_peer: {
    type: STRING,
  },
  is_gender_specific: {
    type: STRING,
  },
  service_duration: {
    type: INTEGER,
  },
  session_duration: {
    type: INTEGER,
  },
  is_offline: {
    type: STRING,
  },
});

Session.belongsTo(Service, { foreignKey: 'service_id', as: 'service' });
Session.belongsTo(AppUser, { foreignKey: 'trainer_id', as: 'trainer' });
Session.hasMany(Booking, { foreignKey: 'session_id', as: 'bookings' });
Booking.belongsTo(Session, { foreignKey: 'session_id', as: 'sessions' });
Session.belongsTo(UserInformation, {
  foreignKey: 'trainer_id',
  as: 'trainer_ui',
  targetKey: 'app_user_id',
});

export default Session;
