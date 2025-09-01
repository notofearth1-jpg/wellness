import { INTEGER, STRING, Model, Optional, DATE, SMALLINT, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';

interface ISystemConfigurationsGroups {
  id: number;
  group_title: string;
  display_sequence: number;
  config_tab: number;
}

interface ISystemConfigurationsGroupsAttributes
  extends Optional<ISystemConfigurationsGroups, 'id'> {}

interface ISystemConfigurationsGroupsInstance
  extends Model<ISystemConfigurationsGroups, ISystemConfigurationsGroupsAttributes>,
    ISystemConfigurationsGroups {}

const SystemConfigurationsGroups = sequelize.define<ISystemConfigurationsGroupsInstance>(
  'system_configuration_groups',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    group_title: {
      type: STRING,
    },
    display_sequence: {
      type: NUMBER,
    },
    config_tab: {
      type: NUMBER,
    },
  }
);

export default SystemConfigurationsGroups;
