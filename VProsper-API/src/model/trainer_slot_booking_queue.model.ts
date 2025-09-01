import { INTEGER, Model, Optional, DATE, STRING } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Session from './session.model';
import Booking from './booking.model';
import UserInformation from './user-information.model';
import Service from './service.model';

interface ITrainerSlotBookingQueue {
  id: string;
  booking_id: number;
  trainer_id: number;
  session_id: number | null;
  created_date: Date;
  schedule_date: string;
  schedule_time: string;
  service_id: number;
}

interface ITrainerSlotBookingQueueAttributes extends Optional<ITrainerSlotBookingQueue, 'id'> {}

export interface ITrainerSlotBookingQueueInstance
  extends Model<ITrainerSlotBookingQueue, ITrainerSlotBookingQueueAttributes>,
    ITrainerSlotBookingQueue {}

const TrainerSlotBookingQueue = sequelize.define<ITrainerSlotBookingQueueInstance>(
  'trainer_slot_booking_queue',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    booking_id: {
      type: INTEGER,
    },
    trainer_id: {
      type: INTEGER,
    },
    session_id: {
      type: INTEGER,
    },
    created_date: {
      type: DATE,
    },
    schedule_date: {
      type: DATE,
    },
    schedule_time: {
      type: STRING,
    },
    service_id: {
      type: INTEGER,
    },
  }
);

TrainerSlotBookingQueue.belongsTo(Booking, { as: 'booking', foreignKey: 'booking_id' });
TrainerSlotBookingQueue.belongsTo(AppUser, { as: 'trainer', foreignKey: 'trainer_id' });
TrainerSlotBookingQueue.belongsTo(UserInformation, {
  as: 'trainer_ui',
  foreignKey: 'trainer_id',
  targetKey: 'app_user_id',
});
TrainerSlotBookingQueue.belongsTo(Session, { as: 'session', foreignKey: 'session_id' });
TrainerSlotBookingQueue.belongsTo(Service, { as: 'service', foreignKey: 'service_id' });

export default TrainerSlotBookingQueue;
