import { INTEGER, Model, Optional, UUIDV1, SMALLINT } from 'sequelize';

import sequelize from '../config/dbContext';

interface IBookingQueue {
  id: string;
  booking_id: number;
  status: number;
}

interface IBookingQueueAttributes extends Optional<IBookingQueue, 'id'> {}

interface IBookingQueueInstance
  extends Model<IBookingQueue, IBookingQueueAttributes>,
    IBookingQueue {}

const BookingQueue = sequelize.define<IBookingQueueInstance>('booking_queue', {
  id: {
    type: UUIDV1,
    primaryKey: true,
    autoIncrement: true,
  },
  booking_id: {
    type: INTEGER,
  },
  status: {
    type: SMALLINT,
  },
});

export default BookingQueue;
