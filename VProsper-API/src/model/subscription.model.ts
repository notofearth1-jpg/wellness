import { INTEGER, STRING, Model, Optional, DATE, SMALLINT, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import SubscriptionPackages from './subscription-packages.model';
import Events from './events.model';

export interface ISubscription {
  id: number;
  entity_type: number;
  entity_record_id: number;
  subscribed_by: number;
  subscription_date: Date;
  expiry_date: Date | null;
  subscription_price: number;
  subscription_discounted_price: number | null;
  expire_in_days: number;
  allow_extension: string | null;
  extension_price: number | null;
  extension_expire_in_days: number | null;
  extension_expiry_date: Date | null;
  subscription_status: number;
  transaction_charge: number | null;
  tax: number | null;  
}

interface ISubscriptionAttributes extends Optional<ISubscription, 'id'> {}

export interface ISubscriptionInstance
  extends Model<ISubscription, ISubscriptionAttributes>,
    ISubscription {}

const Subscription = sequelize.define<ISubscriptionInstance>('subscriptions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  entity_type: {
    type: SMALLINT,
  },
  entity_record_id: {
    type: INTEGER,
  },
  subscribed_by: {
    type: INTEGER,
  },
  subscription_date: {
    type: DATE,
  },
  expiry_date: {
    type: DATE,
  },
  subscription_price: {
    type: NUMBER,
  },
  subscription_discounted_price: {
    type: NUMBER,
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
  extension_expiry_date: {
    type: DATE,
  },
  subscription_status: {
    type: SMALLINT,
  },
  transaction_charge: {
    type: NUMBER,
  },
  tax: {
    type: NUMBER,
  },
});

Subscription.belongsTo(AppUser, { foreignKey: 'subscribed_by', as: 'subscriber' });
Subscription.belongsTo(SubscriptionPackages, { foreignKey: 'entity_record_id', as: 'package' });
Subscription.belongsTo(Events, { foreignKey: 'entity_record_id', as: 'event' });

export default Subscription;
