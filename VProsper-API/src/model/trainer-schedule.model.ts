import { INTEGER, STRING, DATE, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Service from './service.model';
import UserInformation from './user-information.model';
import TrainerInformation from './trainer-information.model';

interface ITrainerSchedule {
  id: number;
  trainer_id: number;
  service_id: number;
  start_date: string | null;
  end_date: string | null;
  is_available: '0' | '1';
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerScheduleAttributes extends Optional<ITrainerSchedule, 'id'> {}

export interface ITrainerScheduleInstance
  extends Model<ITrainerSchedule, ITrainerScheduleAttributes>,
    ITrainerSchedule {}

const TrainerSchedule = sequelize.define<ITrainerScheduleInstance>('trainer_schedule', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  trainer_id: {
    type: INTEGER,
  },
  service_id: {
    type: INTEGER,
  },
  start_date: {
    type: STRING,
  },
  end_date: {
    type: STRING,
  },
  is_available: {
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
});

TrainerSchedule.belongsTo(Service, { as: 'service', foreignKey: 'service_id' });
TrainerSchedule.belongsTo(AppUser, { as: 'trainer', foreignKey: 'trainer_id' });
TrainerSchedule.belongsTo(UserInformation, {
  as: 'TUI',
  foreignKey: 'trainer_id',
  targetKey: 'app_user_id',
});
TrainerSchedule.belongsTo(AppUser, { as: 'CB', foreignKey: 'created_by' });
TrainerSchedule.belongsTo(AppUser, { as: 'MB', foreignKey: 'modified_by' });
TrainerSchedule.belongsTo(TrainerInformation, {
  as: 'TI',
  foreignKey: 'trainer_id',
  targetKey: 'app_user_id',
});

export default TrainerSchedule;
