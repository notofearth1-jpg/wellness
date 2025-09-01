import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Grievances from './grievances.model';

interface IGrievanceConversation {
  id: number;
  grievance_id: number;
  log_date: Date;
  comment: string | null;
  assigned_by: number | null;
  assigned_to: number | null;
  assign_date: Date | null;
  pass_on_reason: string | null;
  file_path: string | null;
  grievance_conversation_id: number | null;
  is_seen: string;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IGrievancesAttributes extends Optional<IGrievanceConversation, 'id'> {}

interface GrievancesInstance
  extends Model<IGrievanceConversation, IGrievancesAttributes>,
    IGrievanceConversation {}

const GrievanceConversation = sequelize.define<GrievancesInstance>('grievance_conversation', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  grievance_id: {
    type: INTEGER,
  },
  log_date: {
    type: DATE,
  },
  comment: {
    type: STRING,
  },
  assigned_by: {
    type: INTEGER,
  },
  assigned_to: {
    type: INTEGER,
  },
  assign_date: {
    type: DATE,
  },
  pass_on_reason: {
    type: STRING,
  },
  file_path: {
    type: STRING,
  },
  grievance_conversation_id: {
    type: INTEGER,
  },
  is_seen: {
    type: STRING,
  },
  modified_by: {
    type: INTEGER,
  },
  modified_date: {
    type: DATE,
  },
});

GrievanceConversation.belongsTo(AppUser, { foreignKey: 'assigned_by', as: 'AB' });
GrievanceConversation.belongsTo(AppUser, { foreignKey: 'assigned_to', as: 'AT' });
GrievanceConversation.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'GCMB' });
Grievances.hasMany(GrievanceConversation, { foreignKey: 'grievance_id' });

export default GrievanceConversation;
