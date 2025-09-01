import { INTEGER, STRING, Model, Optional, JSON, DATE, NUMBER, TIME } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

export enum EventsType {
  Services = 1,
  Library = 2,
}

export interface ILocation {
  lat: number;
  lng: number;
}

export interface IEvents {
  id: number;
  title: string;
  description: string;
  event_start_date: Date | null;
  event_end_date: Date | null;
  event_start_time: Date | null;
  event_end_time: Date | null;
  target_audience: string;
  is_paid_event: string;
  registration_fee: number | null;
  venue: string;
  venue_lat: string;
  venue_long: string;
  permission_letter_submit_date: Date | null;
  permission_approval_date: Date | null;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
  registration_required: string;
  meeting_link: string | null;
}

interface IEventsAttributes extends Optional<IEvents, 'id'> {}

export interface EventsInstance extends Model<IEvents, IEventsAttributes>, IEvents {}

const Events = sequelize.define<EventsInstance>('events', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: STRING,
  },
  description: {
    type: STRING,
  },
  event_start_date: {
    type: DATE,
  },
  event_end_date: {
    type: DATE,
  },
  event_start_time: {
    type: TIME,
  },
  event_end_time: {
    type: TIME,
  },
  target_audience: {
    type: STRING,
  },
  is_paid_event: {
    type: STRING,
  },
  registration_fee: {
    type: NUMBER,
  },
  venue: {
    type: STRING,
  },
  venue_lat: {
    type: STRING,
  },
  venue_long: {
    type: STRING,
  },
  permission_letter_submit_date: {
    type: DATE,
  },
  permission_approval_date: {
    type: DATE,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_date: {
    type: DATE,
    allowNull: true,
  },
  created_by: {
    type: STRING,
  },
  modified_by: {
    type: STRING,
  },
  registration_required: {
    type: STRING,
  },
  meeting_link: {
    type: STRING,
  },
});

Events.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
Events.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default Events;
