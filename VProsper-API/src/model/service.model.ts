import { INTEGER, STRING, Model, Optional, JSON, DATE, SMALLINT } from 'sequelize';
import sequelize from '../config/dbContext';
import ServiceCategory from './service-category.model';
import ServiceSubcategory from './service-subcategory.model';
import IntervalUnitTypes from './interval-unit-types.model';
import AppUser from './app-user.model';
import ServiceCourseContent from './service-course-content.model';

interface IService {
  id: number;
  service_title: string;
  service_desc: string;
  service_pros: [];
  service_precautions: [];
  service_other_notes: [];
  service_tags: [];
  feedback_tags: [];
  service_params: [];
  service_age_min_criteria: number;
  service_age_max_criteria: number;
  service_for_gender: string;
  service_cost: number;
  service_discounted_price: number | null;
  service_duration: number;
  session_duration: number;
  interval_unit_type_id: number;
  service_days: string[];
  cancellation_cutoff_time_hours: number;
  service_category_id: number;
  service_sub_category_id: number;
  is_offline: '0' | '1';
  is_active: string | null;
  deleted: string | null;
  is_published: string | null;
  created_date: Date;
  modified_date: Date | null;
  publish_date: Date | null;
  created_by: number;
  modified_by: number | null;
  is_peer_to_peer: '0' | '1';
  is_gender_specific: '0' | '1';
  free_attempt: number | null;
}

interface IServiceAttributes extends Optional<IService, 'id'> {}

export interface IServiceInstance extends Model<IService, IServiceAttributes>, IService {}

const Service = sequelize.define<IServiceInstance>('services', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  service_title: {
    type: STRING,
  },
  service_desc: {
    type: STRING,
  },
  service_pros: {
    type: JSON,
  },
  service_precautions: {
    type: JSON,
  },
  service_other_notes: {
    type: JSON,
  },
  service_tags: {
    type: JSON,
  },
  feedback_tags: {
    type: JSON,
  },
  service_params: {
    type: JSON,
  },
  service_age_min_criteria: {
    type: INTEGER,
  },
  service_age_max_criteria: {
    type: INTEGER,
  },
  service_for_gender: {
    type: STRING,
  },
  service_cost: {
    type: INTEGER,
  },
  service_discounted_price: {
    type: INTEGER,
  },
  service_duration: {
    type: INTEGER,
  },
  session_duration: {
    type: INTEGER,
  },
  interval_unit_type_id: {
    type: INTEGER,
  },
  service_days: {
    type: JSON,
  },
  cancellation_cutoff_time_hours: {
    type: INTEGER,
  },
  service_category_id: {
    type: INTEGER,
  },
  service_sub_category_id: {
    type: INTEGER,
  },
  is_offline: {
    type: INTEGER,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: INTEGER,
  },
  is_published: {
    type: STRING,
  },
  created_date: {
    type: DATE,
  },
  publish_date: {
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
  is_peer_to_peer: {
    type: STRING,
  },
  is_gender_specific: {
    type: STRING,
  },
  free_attempt: {
    type: SMALLINT,
  },
});

Service.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
Service.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

Service.belongsTo(ServiceCategory, {
  foreignKey: 'service_category_id',
  targetKey: 'id',
  as: 'service_category',
});

ServiceCategory.hasMany(Service, { foreignKey: 'service_category_id', as: 'service' });

Service.belongsTo(ServiceSubcategory, {
  foreignKey: 'service_sub_category_id',
  targetKey: 'id',
  as: 'service_sub_category',
});

Service.belongsTo(IntervalUnitTypes, {
  foreignKey: 'interval_unit_type_id',
  targetKey: 'id',
  as: 'interval_unit_types',
});

export default Service;
