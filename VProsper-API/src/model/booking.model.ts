import { INTEGER, STRING, SMALLINT, Model, Optional, TIME, NUMBER, DECIMAL, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Service from './service.model';
import UserInformation from './user-information.model';
import TrainerBankInfo from './trainer-bank-info.model';
import TrainerInformation from './trainer-information.model';
import Address from './address.model';
import MeetingDetails from './meeting-details.model';

export interface IBooking {
  id: number;
  booking_date: Date;
  schedule_time: string;
  service_id: number;
  trainer_id: number | null;
  service_cost: number;
  service_discounted_price: number | null;
  booking_status: number;
  booking_cancellation_date: Date | null;
  cancellation_reason: string | null;
  session_id: number | null;
  service_otp: string | null;
  booking_location_lat: string | null;
  booking_location_long: string | null;
  booking_address_id: number | null;
  revenue_split_percentage: number | null;
  schedule_date: string;
  tax: number | null;
  transaction_charge: number | null;
  user_id: number;
  booking_number: string | null;
  refund_status: number | null;
  resend_otp_count: number | null;
  otp_rejection_count: number | null;
  paid_to_trainer: string;
  is_peer_to_peer: '0' | '1';
  is_gender_specific: '0' | '1';
  service_duration: number;
  session_duration: number;
  is_offline: '0' | '1';
  address_id: number | null;
}

interface IBookingAttributes extends Optional<IBooking, 'id'> {}

export interface IBookingInstance extends Model<IBooking, IBookingAttributes>, IBooking {}

const Booking = sequelize.define<IBookingInstance>('bookings', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  booking_date: {
    type: DATE,
  },
  schedule_time: {
    type: TIME,
  },
  service_id: {
    type: INTEGER,
  },
  trainer_id: {
    type: INTEGER,
  },
  service_cost: {
    type: NUMBER,
  },
  service_discounted_price: {
    type: NUMBER,
  },
  booking_status: {
    type: SMALLINT,
  },
  booking_cancellation_date: {
    type: DATE,
  },
  cancellation_reason: {
    type: STRING,
  },
  session_id: {
    type: INTEGER,
  },
  service_otp: {
    type: STRING,
  },
  booking_location_lat: {
    type: STRING,
  },
  booking_location_long: {
    type: STRING,
  },
  booking_address_id: {
    type: INTEGER,
  },
  revenue_split_percentage: {
    type: NUMBER,
  },
  schedule_date: {
    type: STRING,
  },
  tax: {
    type: DECIMAL,
  },
  transaction_charge: {
    type: DECIMAL,
  },
  user_id: {
    type: INTEGER,
  },
  booking_number: {
    type: STRING,
  },
  refund_status: {
    type: SMALLINT,
  },
  resend_otp_count: {
    type: SMALLINT,
  },
  otp_rejection_count: {
    type: SMALLINT,
  },
  paid_to_trainer: {
    type: STRING,
  },
  is_peer_to_peer: {
    type: STRING,
  },
  is_gender_specific: {
    type: STRING,
  },
  service_duration: {
    type: INTEGER,
  },
  session_duration: {
    type: INTEGER,
  },
  is_offline: {
    type: STRING,
  },
  address_id: {
    type: INTEGER,
  },
});

Booking.belongsTo(AppUser, { as: 'user', foreignKey: 'user_id' });
Booking.belongsTo(AppUser, { as: 'trainer', foreignKey: 'trainer_id' });
Booking.belongsTo(Service, { as: 'service', foreignKey: 'service_id' });
Booking.hasOne(UserInformation, {
  as: 'trainer_ui',
  foreignKey: 'app_user_id',
  sourceKey: 'trainer_id',
});
Booking.hasOne(UserInformation, {
  as: 'user_ui',
  foreignKey: 'app_user_id',
  sourceKey: 'user_id',
});
Booking.hasOne(TrainerBankInfo, {
  as: 'TBI',
  foreignKey: 'user_id',
  sourceKey: 'trainer_id',
});
Booking.hasOne(TrainerInformation, {
  as: 'TI',
  foreignKey: 'app_user_id',
  sourceKey: 'trainer_id',
});
Booking.belongsTo(Address, { as: 'address', foreignKey: 'address_id' });

export default Booking;
