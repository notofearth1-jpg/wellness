import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, INET } from 'sequelize';

import sequelize from '../config/dbContext';
import TrainerSchedule from './trainer-schedule.model';

interface ITrainerScheduleSlot {
  id: number;
  trainer_schedule_id: number;
  available_day: string;
  available_slot: string;
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerScheduleSlotAttributes extends Optional<ITrainerScheduleSlot, 'id'> {}

export interface TrainerScheduleSlotInstance
  extends Model<ITrainerScheduleSlot, ITrainerScheduleSlotAttributes>,
    ITrainerScheduleSlot {}

const TrainerScheduleSlot = sequelize.define<TrainerScheduleSlotInstance>(
  'trainer_schedule_slots',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    trainer_schedule_id: {
      type: INTEGER,
    },
    available_day: {
      type: STRING,
    },
    available_slot: {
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
  }
);

TrainerSchedule.hasMany(TrainerScheduleSlot, { as: 'TSS', foreignKey: 'trainer_schedule_id' });

export default TrainerScheduleSlot;
