import { INTEGER, STRING, DATE, SMALLINT, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IApplicationConversationHistory {
  id: number;
  application_id: number;
  user_id: number;
  mail_type: number;
  tracking_number: string;
  date_sent: Date;
}

interface IApplicationConversationHistoryAttributes
  extends Optional<IApplicationConversationHistory, 'id'> {}

interface ApplicationConversationHistoryInstance
  extends Model<IApplicationConversationHistory, IApplicationConversationHistoryAttributes>,
    IApplicationConversationHistory {}

const ApplicationConversationHistory = sequelize.define<ApplicationConversationHistoryInstance>(
  'application_conversation_history',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    application_id: {
      type: INTEGER,
    },
    user_id: {
      type: INTEGER,
    },
    mail_type: {
      type: SMALLINT,
    },
    tracking_number: {
      type: STRING,
    },
    date_sent: {
      type: DATE,
    },
  }
);

export default ApplicationConversationHistory;
