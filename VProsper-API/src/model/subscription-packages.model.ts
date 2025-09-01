import { INTEGER, STRING, Model, Optional, DATE, NUMBER, SMALLINT, JSON } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface ISubscriptionPackages {
  id: number;
  package_title: string;
  package_description: string;
  target_audience: string;
  package_price: number;
  package_discounted_price: number;
  expire_in_days: number;
  allow_extension: string;
  extension_price: number;
  extension_expire_in_days: number;
  publish_date: Date | null;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
  library_content: [];
  library_directory: [];
}

interface ISubscriptionPackagesAttributes extends Optional<ISubscriptionPackages, 'id'> {}

interface SubscriptionPackagesInstance
  extends Model<ISubscriptionPackages, ISubscriptionPackagesAttributes>,
    ISubscriptionPackages {}

const SubscriptionPackages = sequelize.define<SubscriptionPackagesInstance>(
  'subscription_packages',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    package_title: {
      type: STRING,
    },
    package_description: {
      type: STRING,
    },
    target_audience: {
      type: STRING,
    },
    package_price: {
      type: INTEGER,
    },
    package_discounted_price: {
      type: INTEGER,
    },
    expire_in_days: {
      type: SMALLINT,
    },
    allow_extension: {
      type: STRING,
    },
    extension_price: {
      type: NUMBER,
    },
    extension_expire_in_days: {
      type: SMALLINT,
    },
    publish_date: {
      type: DATE,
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
      type: STRING,
    },
    modified_by: {
      type: STRING,
    },
    library_content: {
      type: JSON,
    },
    library_directory: {
      type: JSON,
    },
  }
);

SubscriptionPackages.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
SubscriptionPackages.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default SubscriptionPackages;
