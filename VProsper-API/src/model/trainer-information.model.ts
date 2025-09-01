import { INTEGER, STRING, DATE, Model, Optional, JSON, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface ITrainerInformation {
  id: number;
  app_user_id: number;
  address_document_type: number;
  address_document_image_url: string | null;
  identity_document_type: number;
  identity_document_image_url: string | null;
  framework_consent: string | null;
  has_own_session_space: string | null;
  has_space_for_rent: string | null;
  is_marketing_partner: string | null;
  keycode_document_url: string | null;
  certificates: [];
  preferred_location: number[];
  skill_set: number[];
  application_id: number;
  headline: string | null;
  bio: string | null;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerInformationAttributes extends Optional<ITrainerInformation, 'id'> {}

interface TrainerInformationInstance
  extends Model<ITrainerInformation, ITrainerInformationAttributes>,
    ITrainerInformation {}

const TrainerInformation = sequelize.define<TrainerInformationInstance>('trainer_information', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  app_user_id: {
    type: INTEGER,
  },
  address_document_type: {
    type: INTEGER,
  },
  address_document_image_url: {
    type: STRING,
  },
  identity_document_type: {
    type: INTEGER,
  },
  identity_document_image_url: {
    type: STRING,
  },
  framework_consent: {
    type: INTEGER,
  },
  has_own_session_space: {
    type: STRING,
  },
  has_space_for_rent: {
    type: STRING,
  },
  is_marketing_partner: {
    type: STRING,
  },
  keycode_document_url: {
    type: STRING,
  },
  certificates: {
    type: JSON,
  },
  preferred_location: {
    type: JSON,
  },
  skill_set: {
    type: JSON,
  },
  application_id: {
    type: INTEGER,
  },
  headline: {
    type: STRING,
  },
  bio: {
    type: STRING,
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
});

TrainerInformation.belongsTo(AppUser, { foreignKey: 'app_user_id' });
AppUser.hasOne(TrainerInformation, { foreignKey: 'app_user_id' });

export default TrainerInformation;
