import { INTEGER, STRING, DATE, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IRolePermissionAccess {
  id: number;
  role_permission_id: number;
  action_id: number;
  access: string;
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IRolePermissionAccessAttributes extends Optional<IRolePermissionAccess, 'id'> {}

interface RolePermissionAccessInstance
  extends Model<IRolePermissionAccess, IRolePermissionAccessAttributes>,
    IRolePermissionAccess {}

const RolePermissionAccess = sequelize.define<RolePermissionAccessInstance>(
  'role_permission_access',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    role_permission_id: {
      type: INTEGER,
    },
    action_id: {
      type: INTEGER,
    },
    access: {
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
  }
);

export default RolePermissionAccess;
