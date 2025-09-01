import { INTEGER, STRING, Model, Optional, DATE, SMALLINT, NUMBER } from 'sequelize';
import sequelize from '../config/dbContext';
import SystemConfigurationsGroups from './system-configuration-groups.model';

interface ISystemConfigurationsTabs {
  id: number;
  tab_title: string;
  tab_sequence: number;
  is_active: string;
  menu_id: number;
}

interface ISystemConfigurationsTabsAttributes extends Optional<ISystemConfigurationsTabs, 'id'> {}

interface ISystemConfigurationsTabsInstance
  extends Model<ISystemConfigurationsTabs, ISystemConfigurationsTabsAttributes>,
    ISystemConfigurationsTabs {}

const SystemConfigurationsTabs = sequelize.define<ISystemConfigurationsTabsInstance>(
  'system_configuration_tabs',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    tab_title: {
      type: STRING,
      allowNull: false,
    },
    tab_sequence: {
      type: NUMBER,
      allowNull: false,
    },
    is_active: {
      type: STRING,
    },
    menu_id: {
      type: INTEGER,
    },
  }
);

SystemConfigurationsGroups.belongsTo(SystemConfigurationsTabs, {
  foreignKey: 'config_tab',
  as: 'ST',
});

export default SystemConfigurationsTabs;
