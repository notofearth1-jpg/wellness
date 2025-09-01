import { INTEGER, STRING, Model, Optional, SMALLINT } from 'sequelize';

import sequelize from '../config/dbContext';

interface IQuestionnaire {
  id: number;
  question: string;
  questionnaire_type: number;
}

interface IQuestionnaireAttributes extends Optional<IQuestionnaire, 'id'> {}

export interface QuestionnaireInstance
  extends Model<IQuestionnaire, IQuestionnaireAttributes>,
    IQuestionnaire {}

const Questionnaire = sequelize.define<QuestionnaireInstance>('questionnaire', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  question: {
    type: STRING,
  },
  questionnaire_type: {
    type: SMALLINT,
  },
});

export default Questionnaire;
