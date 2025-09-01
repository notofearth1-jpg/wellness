import { INTEGER, STRING, Model, Optional, SMALLINT } from 'sequelize';

import sequelize from '../config/dbContext';

interface IMenuApiPermission {
  id: number;
  menu_item_id: number;
  action_id: number;
  api_endpoint: string;
  http_method: number;
}

interface IMenuApiPermissionAttributes extends Optional<IMenuApiPermission, 'id'> {}

interface MenuApiPermissionInstance
  extends Model<IMenuApiPermission, IMenuApiPermissionAttributes>,
    IMenuApiPermission {}

const MenuApiPermission = sequelize.define<MenuApiPermissionInstance>('menu_api_permissions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  menu_item_id: {
    type: INTEGER,
  },
  action_id: {
    type: INTEGER,
  },
  api_endpoint: {
    type: STRING,
  },
  http_method: {
    type: SMALLINT,
  },
});

export default MenuApiPermission;
