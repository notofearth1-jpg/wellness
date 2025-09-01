import { INTEGER, DATE, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface ISessionCourseCompletedTopics {
  id: number;
  session_id: number;
  service_id: number;
  course_id: number;
  completion_date: Date | null;
}

interface ISessionCourseCompletedTopicsAttributes
  extends Optional<ISessionCourseCompletedTopics, 'id'> {}

interface SessionCourseCompletedTopicsInstance
  extends Model<ISessionCourseCompletedTopics, ISessionCourseCompletedTopicsAttributes>,
    ISessionCourseCompletedTopics {}

const SessionCourseCompletedTopics = sequelize.define<SessionCourseCompletedTopicsInstance>(
  'session_course_completed_topics',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    session_id: {
      type: INTEGER,
    },
    service_id: {
      type: INTEGER,
    },
    course_id: {
      type: INTEGER,
    },
    completion_date: {
      type: DATE,
    },
  }
);

export default SessionCourseCompletedTopics;
