import { INTEGER, STRING, Model, Optional, DATE, SMALLINT } from 'sequelize';
import sequelize from '../config/dbContext';
import SystemConfigurationsGroups from './system-configuration-groups.model';

interface ISystemConfigurations {
  id: number;
  config_key: string;
  config_value: string;
  user_friendly_name: string;
  display_sequence: number;
  group_id: number;
  modified_date: Date;
  control_type: number;
  can_change: string;
}

interface ISystemConfigurationsAttributes extends Optional<ISystemConfigurations, 'id'> {}

interface ISystemConfigurationsInstance
  extends Model<ISystemConfigurations, ISystemConfigurationsAttributes>,
    ISystemConfigurations {}

const SystemConfigurations = sequelize.define<ISystemConfigurationsInstance>(
  'system_configurations',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    config_key: {
      type: STRING,
      allowNull: false,
    },
    config_value: {
      type: STRING,
      allowNull: false,
    },
    user_friendly_name: {
      type: STRING,
      allowNull: false,
    },
    display_sequence: {
      type: SMALLINT,
      allowNull: false,
    },
    group_id: {
      type: INTEGER,
    },
    modified_date: {
      type: DATE,
    },
    control_type: {
      type: SMALLINT,
    },
    can_change: {
      type: STRING,
    },
  }
);

SystemConfigurations.belongsTo(SystemConfigurationsGroups, { foreignKey: 'group_id', as: 'GI' });

export default SystemConfigurations;
