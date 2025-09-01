import { INTEGER, STRING, DATE, Model, Optional, JSON, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import ServiceCategory from './service-category.model';
import TrainerInformation from './trainer-information.model';

export interface ITrainerPreferredServiecType {
  id: number;
  trainer_id: number;
  user_id: number;
  service_category_id: number;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
  is_approved: string | null;
  approved_date: Date | null;
  approved_by: number | null;
}

export interface ISkill {
  id: number;
}

interface ITrainerPreferredServiecTypeAttributes
  extends Optional<ITrainerPreferredServiecType, 'id'> {}

interface TrainerPreferredServiecTypeInstance
  extends Model<ITrainerPreferredServiecType, ITrainerPreferredServiecTypeAttributes>,
    ITrainerPreferredServiecType {}

const TrainerPreferredServiecType = sequelize.define<TrainerPreferredServiecTypeInstance>(
  'trainer_preferred_service_type',
  {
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
    service_category_id: {
      type: INTEGER,
    },
    is_active: {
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
      allowNull: true,
    },
    is_approved: {
      type: INTEGER,
    },
    approved_date: {
      type: DATE,
      allowNull: true,
    },
    approved_by: {
      type: STRING,
    },
  }
);

TrainerPreferredServiecType.belongsTo(ServiceCategory, {
  as: 'SC',
  foreignKey: 'service_category_id',
});
ServiceCategory.hasMany(TrainerPreferredServiecType, {
  as: 'TPST',
  foreignKey: 'service_category_id',
});
// TrainerPreferredServiecType.belongsTo(TrainerInformation, { foreignKey: 'trainer_id' });
TrainerInformation.hasMany(TrainerPreferredServiecType, { as: 'TPST', foreignKey: 'trainer_id' });

export default TrainerPreferredServiecType;
