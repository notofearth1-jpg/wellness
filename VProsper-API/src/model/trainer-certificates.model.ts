import { INTEGER, STRING, DATE, Model, Optional, JSON, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import ServiceCategory from './service-category.model';

interface ITrainerCertificates {
  id: number;
  trainer_id: number;
  user_id: number;
  cert_type: number;
  exp_month: number;
  exp_year: number;
  cert_image_url: string;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date | null;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerCertificatesAttributes extends Optional<ITrainerCertificates, 'id'> {}

interface TrainerCertificatesInstance
  extends Model<ITrainerCertificates, ITrainerCertificatesAttributes>,
    ITrainerCertificates {}

const TrainerCertificates = sequelize.define<TrainerCertificatesInstance>('trainer_certificates', {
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
  cert_type: {
    type: INTEGER,
  },
  cert_image_url: {
    type: STRING,
  },
  exp_month: {
    type: INTEGER,
  },
  exp_year: {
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
});

TrainerCertificates.belongsTo(ServiceCategory, { as: 'SC', foreignKey: 'cert_type' });
export default TrainerCertificates;
