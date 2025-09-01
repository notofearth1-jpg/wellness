import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IServiceCategory {
  id: number;
  category_title: string;
  category_options: [];
  category_desc: string;
  poster_image: string;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
  is_available_for_certificate: string;
}

interface IServiceCategoryAttributes
  extends Optional<Optional<IServiceCategory, 'id'>, 'is_available_for_certificate'> {}

interface ServiceCategoryInstance
  extends Model<IServiceCategory, IServiceCategoryAttributes>,
    IServiceCategory {}

const ServiceCategory = sequelize.define<ServiceCategoryInstance>('service_category', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  category_title: {
    type: STRING,
  },
  category_options: {
    type: JSON,
  },
  category_desc: {
    type: STRING,
  },
  poster_image: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: INTEGER,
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
  is_available_for_certificate: {
    type: STRING,
  },
});

ServiceCategory.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
ServiceCategory.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default ServiceCategory;
