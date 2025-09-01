import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Booking from './booking.model';
import { GRIEVANCE_STATUS } from '../utils/app-enumeration';

interface IGrievances {
  id: number;
  complainer_id:number;
  complaint_date:Date;
  complaint_title:string;
  complaint_detail:string;
  is_valid_complaint: string | null;
  validated_by:number | null;
  against_trainer_id:number | null;
  booking_id:number |null;
  grievance_status:number;
  modified_date: Date | null;
  modified_by: number | null;
}

interface IGrievancesAttributes extends Optional<IGrievances, 'id'> {}

interface GrievancesInstance extends Model<IGrievances, IGrievancesAttributes>, IGrievances {}

const Grievances = sequelize.define<GrievancesInstance>('grievances', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  complainer_id: {
    type: INTEGER,
  },
  complaint_date: {
    type: DATE,
  },
  grievance_status: {
    type: INTEGER,
    validate: {
      isIn: [Object.values(GRIEVANCE_STATUS)],
    },
  },
  complaint_title: {
    type: STRING,
  },
  complaint_detail: {
    type: STRING,
  },
  is_valid_complaint: {
    type: STRING,
  },
  validated_by: {
    type: INTEGER,
  },
  against_trainer_id: {
    type: INTEGER,
  },
  booking_id: {
    type: INTEGER,
  },
  modified_date: {
    type: DATE,
    allowNull: true,
  },
  modified_by: {
    type: INTEGER,
  },
});

Grievances.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });
Grievances.belongsTo(AppUser, { foreignKey: 'complainer_id', as: 'CB' });
Grievances.belongsTo(AppUser, { foreignKey: 'against_trainer_id', as :'AT' });
Grievances.belongsTo(AppUser, { foreignKey: 'validated_by' });
Grievances.belongsTo(Booking, { foreignKey: 'booking_id' }); 

export default Grievances;
