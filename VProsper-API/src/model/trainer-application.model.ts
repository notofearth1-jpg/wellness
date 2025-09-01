import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IApplicationContent {
  framework_consent?: boolean;
  skill_set?: number[];
  preferred_location?: number[];
  address?: IAddress;
  gender?: number;
  dob?: string;
  is_marketing_partner?: boolean;
  health_questionnaire?: IHealthQuestionnaire[];
  has_own_session_space?: boolean;
  has_space_for_rent?: boolean;
  identity_document_id?: number;
  identity_document_image_url?: string;
  address_document_id?: number;
  address_document_image_url?: string;
  certificates?: ICertificate[];
  keycode_document_url?: string;
  overview_section_status?: IOverviewSectionStatus;
}

export interface IAddress {
  address_line_1: string | null;
  address_line_2: string | null;
  address_line_3: string | null;
  city?: string;
  state_id?: number;
  postcode?: string;
}

export interface IHealthQuestionnaire {
  question_id: number;
  answer: string;
}

export interface ICertificate {
  type: number;
  exp_month: number;
  exp_year: number;
}

export interface IOverviewSectionStatus {
  completed: number[];
  in_progress: number[];
}

export interface ITrainerApplication {
  id: number;
  user_id: number;
  submitted_date: Date | null;
  application_content: IApplicationContent | null;
  keycode: string | null;
  keycode_expiry: Date | null;
  keycode_generated_count: number | null;
  application_status: number;
  rejected_date: Date | null;
  assessment_notes: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface ITrainerApplicationAttributes extends Optional<ITrainerApplication, 'id'> {}

export interface ITrainerApplicationInstance
  extends Model<ITrainerApplication, ITrainerApplicationAttributes>,
    ITrainerApplication {}

const TrainerApplication = sequelize.define<ITrainerApplicationInstance>('trainer_applications', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: INTEGER,
  },
  submitted_date: {
    type: DATE,
  },
  application_content: {
    type: JSON,
  },
  keycode: {
    type: STRING,
  },
  keycode_expiry: {
    type: DATE,
  },
  keycode_generated_count: {
    type: SMALLINT,
  },
  application_status: {
    type: SMALLINT,
  },
  rejected_date: {
    type: DATE,
  },
  assessment_notes: {
    type: STRING,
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
});

TrainerApplication.belongsTo(AppUser, { foreignKey: 'user_id' });
TrainerApplication.belongsTo(AppUser, { as: 'CB', foreignKey: 'created_by' });
TrainerApplication.belongsTo(AppUser, { as: 'MB', foreignKey: 'modified_by' });

export default TrainerApplication;
