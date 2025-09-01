import { INTEGER, STRING, Model, Optional, UUID, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface INotificationTokens {
  id: number;
  user_id: number;
  fcm_token: string;
  token_capture_date: Date;
}

interface INotificationTokensAttributes extends Optional<INotificationTokens, 'id'> {}

interface NotificationTokensInstance
  extends Model<INotificationTokens, INotificationTokensAttributes>,
    INotificationTokens {}

const NotificationTokens = sequelize.define<NotificationTokensInstance>('notification_tokens', {
  id: {
    type: UUID,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: INTEGER,
  },
  fcm_token: {
    type: STRING,
  },
  token_capture_date: {
    type: DATE,
  },
});

NotificationTokens.belongsTo(AppUser, { foreignKey: 'user_id', as: 'app_users' });
AppUser.hasOne(NotificationTokens, { foreignKey: 'user_id', as: 'token' });

export default NotificationTokens;
