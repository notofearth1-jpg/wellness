import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import TrainerApplication from './trainer-application.model';
import AppUser from './app-user.model';

interface IApplicationReviewLogs {
  id: number;
  application_id: number;
  review_date: Date;
  review_status: number;
  review_comment: string | null;
  section_review_status: Object | null;
  reviewed_by: number;
}

interface IApplicationReviewLogsAttributes extends Optional<IApplicationReviewLogs, 'id'> {}

export interface IApplicationReviewLogsInstance
  extends Model<IApplicationReviewLogs, IApplicationReviewLogsAttributes>,
    IApplicationReviewLogs {}

const ApplicationReviewLogs = sequelize.define<IApplicationReviewLogsInstance>(
  'application_review_logs',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    application_id: {
      type: INTEGER,
    },
    review_date: {
      type: DATE,
    },
    review_status: {
      type: SMALLINT,
    },
    review_comment: {
      type: STRING,
    },
    section_review_status: {
      type: JSON,
    },
    reviewed_by: {
      type: INTEGER,
    },
  }
);

TrainerApplication.hasMany(ApplicationReviewLogs, { foreignKey: 'application_id', as: 'ARL' });
ApplicationReviewLogs.belongsTo(AppUser, { foreignKey: 'reviewed_by', as: 'reviewer' });

export default ApplicationReviewLogs;
