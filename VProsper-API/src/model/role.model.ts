import { INTEGER, STRING, DATE, SMALLINT, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IRole {
  id: number;
  roles: string;
  is_active: string;
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IRoleAttributes extends Optional<IRole, 'id'> {}

interface RoleInstance extends Model<IRole, IRoleAttributes>, IRole {}

const Role = sequelize.define<RoleInstance>('roles', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  roles: {
    type: STRING,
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

export default Role;
