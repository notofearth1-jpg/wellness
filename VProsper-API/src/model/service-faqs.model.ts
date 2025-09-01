import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';

export enum ServiceFaqsType {
  Services = 1,
  Application = 2,
}

interface IServiceFaqs {
  id: number;
  question_id: string;
  service_id: number;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  created_by: number | null;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IServiceFaqsAttributes extends Optional<IServiceFaqs, 'id'> {}

interface ServiceFaqsInstance extends Model<IServiceFaqs, IServiceFaqsAttributes>, IServiceFaqs {}

const ServiceFaqs = sequelize.define<ServiceFaqsInstance>('service_faqs', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  question_id: {
    type: STRING,
  },
  service_id: {
    type: INTEGER,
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

export default ServiceFaqs;
