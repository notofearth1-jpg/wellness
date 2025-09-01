import { INTEGER, Model, Optional, UUIDV1, DATE, SMALLINT } from 'sequelize';

import sequelize from '../config/dbContext';

interface IBookingAllotmentProgress {
  id: string;
  process_date: Date;
  no_of_bookings: number;
  total_processed: number | null;
  total_unprocessed: number | null;
  status: number;
  process_type: number;
}

interface IBookingAllotmentProgressAttributes extends Optional<IBookingAllotmentProgress, 'id'> {}

interface IBookingAllotmentProgressInstance
  extends Model<IBookingAllotmentProgress, IBookingAllotmentProgressAttributes>,
    IBookingAllotmentProgress {}

const BookingAllotmentProgress = sequelize.define<IBookingAllotmentProgressInstance>(
  'booking_allotment_progress',
  {
    id: {
      type: UUIDV1,
      primaryKey: true,
      autoIncrement: true,
    },
    process_date: {
      type: DATE,
    },
    no_of_bookings: {
      type: INTEGER,
    },
    total_processed: {
      type: INTEGER,
    },
    total_unprocessed: {
      type: INTEGER,
    },
    status: {
      type: SMALLINT,
    },
    process_type: {
      type: SMALLINT,
    },
  }
);

export default BookingAllotmentProgress;
