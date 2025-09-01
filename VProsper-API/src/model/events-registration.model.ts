import { INTEGER, STRING, Model, Optional, DATE, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import Events from './events.model';

interface IEventRegistration {
  id: number;
  event_id: number;
  registration_date: Date;
  first_name: string;
  last_name: string;
  participant_age: number | null;
  email_address: string;
  mobile_number: string;
  app_user_id: number;
}

interface IEventRegistrationAttributes extends Optional<IEventRegistration, 'id'> {}

interface IEventRegistrationInstance
  extends Model<IEventRegistration, IEventRegistrationAttributes>,
    IEventRegistration {}

const EventRegistration = sequelize.define<IEventRegistrationInstance>('event_registrations', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  event_id: {
    type: INTEGER,
  },
  registration_date: {
    type: DATE,
  },
  first_name: {
    type: STRING,
  },
  last_name: {
    type: STRING,
  },
  participant_age: {
    type: NUMBER,
  },
  email_address: {
    type: STRING,
  },
  mobile_number: {
    type: STRING,
  },
  app_user_id: {
    type: INTEGER,
  },
});

EventRegistration.belongsTo(Events, { foreignKey: 'event_id', as: 'E' });

export default EventRegistration;
