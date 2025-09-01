import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

export enum FaqsType {
  Services = 1,
  Application = 2,
}

interface IFaqs {
  id: number;
  question: string;
  faq_type: FaqsType;
  answer: string;
  is_common_for_service: string;
  reference_links: [];
  tags: [];
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
}

interface IFaqsAttributes extends Optional<IFaqs, 'id'> {}

interface FaqsInstance extends Model<IFaqs, IFaqsAttributes>, IFaqs {}

const Faqs = sequelize.define<FaqsInstance>('faqs', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  faq_type: {
    type: INTEGER,
    validate: {
      isIn: [Object.values(FaqsType)],
    },
  },
  question: {
    type: STRING,
  },
  is_common_for_service: {
    type: STRING,
  },
  answer: {
    type: STRING,
  },
  reference_links: {
    type: JSON,
  },
  tags: {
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

Faqs.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
Faqs.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default Faqs;
