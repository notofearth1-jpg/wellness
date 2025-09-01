import { INTEGER, STRING, Model, Optional, DATE, SMALLINT, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import Booking from './booking.model';
import RevenueSplitHeader from './revenue-split-header.model';

interface IRevenueSplitDetails {
  id: number;
  rev_split_header_id: number;
  booking_id: number;
  booking_amount: number;
  split_amount: number;
  revenue_split_percentage: number;
}

interface IRevenueSplitDetailsAttributes extends Optional<IRevenueSplitDetails, 'id'> {}

interface IRevenueSplitDetailsInstance
  extends Model<IRevenueSplitDetails, IRevenueSplitDetailsAttributes>,
    IRevenueSplitDetails {}

const RevenueSplitDetails = sequelize.define<IRevenueSplitDetailsInstance>(
  'revenue_split_details',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    rev_split_header_id: {
      type: INTEGER,
    },
    booking_id: {
      type: INTEGER,
    },
    booking_amount: {
      type: INTEGER,
    },
    split_amount: {
      type: INTEGER,
    },
    revenue_split_percentage: {
      type: NUMBER,
    },
  }
);

Booking.hasMany(RevenueSplitDetails, { as: 'RSD', foreignKey: 'booking_id' });
RevenueSplitDetails.belongsTo(Booking, { as: 'bookings', foreignKey: 'booking_id' });
RevenueSplitHeader.hasMany(RevenueSplitDetails, { as: 'RSD', foreignKey: 'rev_split_header_id' });
RevenueSplitDetails.belongsTo(RevenueSplitHeader, { as: 'RSH', foreignKey: 'rev_split_header_id' });

export default RevenueSplitDetails;
