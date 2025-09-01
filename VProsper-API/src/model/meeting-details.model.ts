import { INTEGER, STRING, Model, Optional, UUID, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IMeetingDetails {
  id: number;
  meeting_link: string;
  created_date: Date;
  expiry_date: Date;
  is_current: string;
  trainer_id: number;
}

interface IMeetingDetailsAttributes extends Optional<IMeetingDetails, 'id'> {}

export interface IMeetingDetailsInstance
  extends Model<IMeetingDetails, IMeetingDetailsAttributes>,
    IMeetingDetails {}

const MeetingDetails = sequelize.define<IMeetingDetailsInstance>('meeting_details', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  meeting_link: {
    type: STRING,
  },
  trainer_id: {
    type: INTEGER,
  },
  is_current: {
    type: STRING,
  },
  created_date: {
    type: DATE,
  },
  expiry_date: {
    type: DATE,
  },
});

MeetingDetails.belongsTo(AppUser, { foreignKey: 'trainer_id', as: 'trainer' });
AppUser.hasOne(MeetingDetails, { foreignKey: 'trainer_id', as: 'MD' });

export default MeetingDetails;
