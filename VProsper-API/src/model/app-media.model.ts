import { INTEGER, STRING, Model, Optional, JSON, DATE, Sequelize, DataTypes } from 'sequelize';
import sequelize from '../config/dbContext';
import Service from './service.model';
import Highlights from './highlights.model';
import Events from './events.model';
import Blogs from './blogs.model';
import TrainerCertificates from './trainer-certificates.model';
import AppUser from './app-user.model';
import Session from './session.model';

export enum EntityType {
  Highlight = 1,
  Services = 2,
  Identity = 3,
  Post = 4,
  Events = 5,
  Blogs = 6,
  Profile = 7,
  Certificates = 8,
  Session = 9,
  ServiceCategory = 10,
  SystemHelp = 11,
  LibraryContent = 12,
  LibraryDirectory = 13,
  Notification = 14,
  Grievances = 15,
}

export interface IAppMedia {
  id: number;
  entity_type: EntityType;
  entity_record_id: number;
  media_type: string;
  media_url: string;
  media_title: string;
  media_description: string;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
}

interface IAppMediaAttributes extends Optional<IAppMedia, 'id'> {}

interface AppMediaInstance extends Model<IAppMedia, IAppMediaAttributes>, IAppMedia {}

const AppMedia = sequelize.define<AppMediaInstance>('app_media', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  entity_type: {
    type: INTEGER,
    validate: {
      isIn: [Object.values(EntityType)],
    },
  },
  entity_record_id: {
    type: DataTypes.INTEGER,
    references: {
      model: 'Service',
      key: 'id',
    },
  },
  media_type: {
    type: STRING,
  },
  media_url: {
    type: STRING,
  },
  media_title: {
    type: STRING,
  },
  media_description: {
    type: STRING,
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
});

// Set up the associations without foreign key constraints
Service.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false });
Highlights.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false });
Events.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false });
Blogs.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false });
TrainerCertificates.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false });
AppUser.hasOne(AppMedia, { foreignKey: 'entity_record_id', constraints: false, as: 'pp' });
Session.hasMany(AppMedia, { foreignKey: 'entity_record_id', constraints: false, as: 'SM' });

export default AppMedia;
