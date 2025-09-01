import { INTEGER, STRING, DATE, Model, Optional, JSON, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import City from './cite.model';

interface IUserPreference {
  id: number;
  user_id: number;
  trainer_id: number | null;
  preference_key: string;
  preference_value: string;
}

interface IUserPreferenceAttributes extends Optional<IUserPreference, 'id'> {}

interface UserPreferenceInstance
  extends Model<IUserPreference, IUserPreferenceAttributes>,
    IUserPreference {}

const UserPreference = sequelize.define<UserPreferenceInstance>('user_preference', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  trainer_id: {
    type: INTEGER,
  },
  user_id: {
    type: INTEGER,
  },
  preference_key: {
    type: STRING,
  },
  preference_value: {
    type: STRING,
  },
});

export default UserPreference;
