import { INTEGER, STRING, DATE, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';
import RolePermissionAccess from './role-permission.model';

interface IRolePermission {
  id: number;
  role_id: number;
  menu_item_id: number;
  is_active: string;
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IRolePermissionAttributes extends Optional<IRolePermission, 'id'> {}

interface RolePermissionInstance
  extends Model<IRolePermission, IRolePermissionAttributes>,
    IRolePermission {}

const RolePermission = sequelize.define<RolePermissionInstance>('role_permissions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  role_id: {
    type: INTEGER,
  },
  menu_item_id: {
    type: INTEGER,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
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

RolePermission.hasMany(RolePermissionAccess, {
  sourceKey: 'id',
  foreignKey: 'role_permission_id',
  as: 'RPA',
});

RolePermissionAccess.belongsTo(RolePermission, {
  foreignKey: 'role_permission_id',
  as: 'RP',
});

export default RolePermission;
