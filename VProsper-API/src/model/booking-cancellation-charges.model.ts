import { INTEGER, STRING, Model, Optional, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import Service from './service.model';
import AppUser from './app-user.model';

interface IBookingCancellationCharges {
  id: number;
  service_id: number | null;
  cancellation_cutoff_hours: number;
  cancellation_refund_percentage: number;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by?: number;
}

export interface BookingCancellationChargesExtended extends BookingCancellationChargesInstance {
  service_title: string | null; // Define service_title property
}

interface IBookingCancellationChargesAttributes
  extends Optional<IBookingCancellationCharges, 'id'> {}

interface BookingCancellationChargesInstance
  extends Model<IBookingCancellationCharges, IBookingCancellationChargesAttributes>,
    IBookingCancellationCharges {
  service: any;
}

const BookingCancellationCharges = sequelize.define<BookingCancellationChargesInstance>(
  'booking_cancellation_charges',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    service_id: {
      type: INTEGER,
    },
    cancellation_cutoff_hours: {
      type: INTEGER,
    },
    cancellation_refund_percentage: {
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
    created_by: {
      type: INTEGER,
    },
    modified_by: {
      type: INTEGER,
    },
  }
);

BookingCancellationCharges.belongsTo(Service, {
  foreignKey: 'service_id',
  targetKey: 'id',
  as: 'service',
});

BookingCancellationCharges.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
BookingCancellationCharges.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default BookingCancellationCharges;
