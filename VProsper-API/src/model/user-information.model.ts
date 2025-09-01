import { INTEGER, STRING, DATE, Model, Optional, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import { IHealthQuestionnaireOption } from '../data/interfaces/profile.interface';
import Relation from './relation.model';
import GenderIdentity from './gender-identity.model';
import AppUser from './app-user.model';
import TrainerInformation from './trainer-information.model';

interface IUserInformation {
  id: number;
  app_user_id: number;
  full_name: string | null;
  alternate_phone: string | null;
  relation_id: number | null;
  email: string | null;
  gender_id: number | null;
  dob: string | null;
  languages: number[] | null;
  interest: number[] | null;
  blood_group: string | null;
  health_questionnaire: IHealthQuestionnaireOption['value'] | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
  deleted: string | null;
}

interface IUserInformationAttributes extends Optional<IUserInformation, 'id'> {}

export interface UserInformationInstance
  extends Model<IUserInformation, IUserInformationAttributes>,
    IUserInformation {}

const UserInformation = sequelize.define<UserInformationInstance>('user_information', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  app_user_id: {
    type: INTEGER,
  },
  full_name: {
    type: STRING,
  },
  alternate_phone: {
    type: STRING,
  },
  relation_id: {
    type: INTEGER,
  },
  email: {
    type: STRING,
  },
  gender_id: {
    type: INTEGER,
  },
  dob: {
    type: STRING,
  },
  languages: {
    type: JSON,
  },
  interest: {
    type: JSON,
  },
  blood_group: {
    type: STRING,
  },
  health_questionnaire: {
    type: JSON,
  },
  created_by: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_by: {
    type: INTEGER,
  },
  modified_date: {
    type: DATE,
    allowNull: true,
  },
  deleted: {
    type: STRING,
  },
});

Relation.hasMany(UserInformation, {
  sourceKey: 'id',
  foreignKey: 'relation_id',
  as: 'user_information',
});

UserInformation.belongsTo(Relation, {
  foreignKey: 'relation_id',
  as: 'relation',
});

GenderIdentity.hasMany(UserInformation, {
  sourceKey: 'id',
  foreignKey: 'gender_id',
  as: 'UI',
});

UserInformation.belongsTo(GenderIdentity, {
  foreignKey: 'gender_id',
  as: 'GI',
});

UserInformation.belongsTo(AppUser, { foreignKey: 'app_user_id' });
AppUser.hasOne(UserInformation, { foreignKey: 'app_user_id' });
AppUser.hasOne(UserInformation, { as: 'UI', foreignKey: 'app_user_id' });

export default UserInformation;
