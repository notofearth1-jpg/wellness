import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from '../model/app-user.model';

interface ITrainerFeedback {
  id: number;
  user_id: number;
  trainer_id: number;
  ratings: number;
  comments: string | null;
  deleted: string | null;
  created_date: Date | null;
  modified_date: Date | null;
}

interface ITrainerFeedbackAttributes extends Optional<ITrainerFeedback, 'id'> {}

interface TrainerFeedbackInstance
  extends Model<ITrainerFeedback, ITrainerFeedbackAttributes>,
    ITrainerFeedback {}

const TrainerFeedback = sequelize.define<TrainerFeedbackInstance>('trainer_feedback', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: INTEGER,
  },
  trainer_id: {
    type: INTEGER,
  },
  ratings: {
    type: INTEGER,
  },
  comments: {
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
  },
});

TrainerFeedback.belongsTo(AppUser, { foreignKey: 'user_id', as: 'UI' });
TrainerFeedback.belongsTo(AppUser, { foreignKey: 'trainer_id', as: 'TI' });

export default TrainerFeedback;
