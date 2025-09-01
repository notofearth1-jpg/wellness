import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import ServiceCategory from './service-category.model';
import AppUser from './app-user.model';

interface IServicesubcategory {
  id: number;
  sub_category_title: string;
  service_category_id: number;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IServiceCategoryAttributes extends Optional<IServicesubcategory, 'id'> {}

interface ServiceSubcategoryInstance
  extends Model<IServicesubcategory, IServiceCategoryAttributes>,
    IServicesubcategory {}

const ServiceSubcategory = sequelize.define<ServiceSubcategoryInstance>('service_sub_category', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  sub_category_title: {
    type: STRING,
  },
  service_category_id: {
    type: INTEGER,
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
});

ServiceSubcategory.belongsTo(ServiceCategory, { foreignKey: 'service_category_id' });
ServiceSubcategory.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
ServiceSubcategory.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default ServiceSubcategory;
