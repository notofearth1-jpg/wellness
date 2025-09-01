import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Booking from './booking.model';
import { Json } from 'sequelize/types/utils';
import Service from './service.model';

interface IServiceRatings {
  id: number;
  service_id:number;
  user_id:number;
  ratings:number;
  comments:string | null;
  insights: string | null;
  likes:Json | null;
  not_likes:Json | null;
  review_date: Date | null;
  booking_id: number;
}

interface ISeroviceRatingsAttributes extends Optional<IServiceRatings, 'id'> {}

interface ServiceRatingInstance extends Model<IServiceRatings, ISeroviceRatingsAttributes>, IServiceRatings {}

const ServiceRatings = sequelize.define<ServiceRatingInstance>('service_ratings', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  service_id: {
    type: INTEGER,
  },
  user_id: {
    type: INTEGER,
  },
  ratings: {
    type: INTEGER,
  },
  comments: {
    type: STRING,
  },
  insights: {
    type: STRING,
  },
  likes:{
    type: JSON,
  },
  not_likes:{
    type: JSON,
  },
  review_date: {
    type: DATE,
  },
  booking_id:{
    type: INTEGER
  }
});

ServiceRatings.belongsTo(AppUser, { foreignKey: 'user_id', as: 'UI' });
ServiceRatings.belongsTo(Booking, { foreignKey: 'booking_id', as: 'BI' });
ServiceRatings.belongsTo(Service, { foreignKey: 'service_id', as: 'SI' });

export default ServiceRatings;
