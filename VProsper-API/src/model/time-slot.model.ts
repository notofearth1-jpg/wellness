import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import Service from './service.model';

export enum TimeSlotType {
  Services = 1,
  Application = 2,
}

interface ITimeSlot {
  id: number;
  service_id: number;
  slot: [];
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number | null;
  modified_by: number | null;
}

interface ITimeSlotAttributes extends Optional<ITimeSlot, 'id'> {}

interface TimeSlotInstance extends Model<ITimeSlot, ITimeSlotAttributes>, ITimeSlot {}

const TimeSlot = sequelize.define<TimeSlotInstance>('time_slots', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  service_id: {
    type: INTEGER,
  },
  slot: {
    type: JSON,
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
    type: INTEGER,
  },
  modified_by: {
    type: INTEGER,
  },
});

Service.hasOne(TimeSlot, { foreignKey: 'service_id', as: 'time_slots' });

export default TimeSlot;
