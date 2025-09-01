import { INTEGER, STRING, Model, Optional, DATE, JSON } from 'sequelize';
import sequelize from '../config/dbContext';
import SessionCourseCompletedTopics from './session-course-completed-topics.model';
import Service from './service.model';

interface IServiceCourseContent {
  id: number;
  content_title: string;
  content_desc: string;
  content_delivery_time: number;
  content_image_url: string;
  content_sequence: number;
  library_content: [];
  library_directory: [];
  service_id: number;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
}

interface IServiceCourseContentAttributes extends Optional<IServiceCourseContent, 'id'> {}

interface ServiceCourseContentInstance
  extends Model<IServiceCourseContent, IServiceCourseContentAttributes>,
    IServiceCourseContent {}

const ServiceCourseContent = sequelize.define<ServiceCourseContentInstance>(
  'service_course_content',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    content_title: {
      type: STRING,
    },
    content_desc: {
      type: STRING,
    },
    content_image_url: {
      type: STRING,
    },
    content_sequence: {
      type: STRING,
    },
    library_content: {
      type: JSON,
    },
    library_directory: {
      type: JSON,
    },
    content_delivery_time: {
      type: INTEGER,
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
  }
);

ServiceCourseContent.hasOne(SessionCourseCompletedTopics, { foreignKey: 'course_id', as: 'SCE' });
ServiceCourseContent.belongsTo(Service, { foreignKey: 'service_id', as: 'service' });
Service.hasMany(ServiceCourseContent, { foreignKey: 'service_id', as: 'SCC' });

export default ServiceCourseContent;
