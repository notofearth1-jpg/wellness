import { INTEGER, STRING, DATE, Model, Optional, JSON, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import City from './cite.model';
import TrainerInformation from './trainer-information.model';

interface ITrainerPreferredLocations {
  id: number;
  trainer_id: number;
  user_id: number;
  location_id: number;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
  is_default: string | null;
}

interface ITrainerPreferredLocationsAttributes extends Optional<ITrainerPreferredLocations, 'id'> {}

interface TrainerPreferredLocationsInstance
  extends Model<ITrainerPreferredLocations, ITrainerPreferredLocationsAttributes>,
    ITrainerPreferredLocations {}

const TrainerPreferredLocations = sequelize.define<TrainerPreferredLocationsInstance>(
  'trainer_preferred_locations',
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
    location_id: {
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
    is_default: {
      type: STRING,
    },
  }
);

TrainerPreferredLocations.belongsTo(City, { as: 'CT', foreignKey: 'location_id' });
City.hasMany(TrainerPreferredLocations, { as: 'TPL', foreignKey: 'location_id' });
TrainerInformation.hasMany(TrainerPreferredLocations, { as: 'TPL', foreignKey: 'trainer_id' });

export default TrainerPreferredLocations;
