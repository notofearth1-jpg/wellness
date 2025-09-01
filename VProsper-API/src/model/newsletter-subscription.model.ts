import { INTEGER, STRING, Model, Optional, DATE } from 'sequelize';

import sequelize from '../config/dbContext';

interface INewsletterSubscription {
  id: number;
  email: string;
  subscribed_at: Date;
}

interface INewsletterSubscriptionAttributes extends Optional<INewsletterSubscription, 'id'> {}

interface INewsletterSubscriptionInstance
  extends Model<INewsletterSubscription, INewsletterSubscriptionAttributes>,
    INewsletterSubscription {}

const NewsletterSubscription = sequelize.define<INewsletterSubscriptionInstance>(
  'newsletter_subscriptions',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    email: {
      type: STRING,
    },
    subscribed_at: {
      type: DATE,
    },
  }
);

export default NewsletterSubscription;
