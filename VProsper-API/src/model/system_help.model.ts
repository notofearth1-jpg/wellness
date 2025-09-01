import {
  INTEGER,
  STRING,
  Model,
  Optional,
  JSON,
  DATE,
  FLOAT,
  json,
  TEXT,
  DECIMAL,
} from 'sequelize';
import sequelize from '../config/dbContext';
import HelpCategory from './help-category';
import AppUser from './app-user.model';

interface ISystemHelp {
  id: number;
  topic: string;
  help_category_id: number;
  display_sequence: number;
  tags: object | null;
  help_description: string;
  reference_links: [] | null;
  help_video_url: string | null;
  target_audiance: string;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
}

interface ISystemHelpAttributes extends Optional<ISystemHelp, 'id'> {}

interface SystemHelpInstance extends Model<ISystemHelp, ISystemHelpAttributes>, ISystemHelp {}

const SystemHelp = sequelize.define<SystemHelpInstance>('system_help', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  topic: {
    type: STRING,
  },
  display_sequence: {
    type: DECIMAL,
  },
  help_category_id: {
    type: INTEGER,
  },
  tags: {
    type: JSON,
  },
  help_description: {
    type: STRING,
  },
  reference_links: {
    type: JSON,
  },
  help_video_url: {
    type: STRING,
  },
  target_audiance: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: STRING,
  },
  created_date: {
    type: DATE,
  },
  modified_date: {
    type: DATE,
  },
  created_by: {
    type: INTEGER,
  },
  modified_by: {
    type: INTEGER,
  },
});

SystemHelp.belongsTo(HelpCategory, { foreignKey: 'help_category_id', targetKey: 'id' });
SystemHelp.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
SystemHelp.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default SystemHelp;
