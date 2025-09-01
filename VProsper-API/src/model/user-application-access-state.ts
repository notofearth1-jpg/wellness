import { INTEGER, STRING, DATE, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface IUserApplicationAccessState {
  id: number;
  user_name: string;
  role_id: number;
  last_accessed_at: Date;  
}

interface IUserApplicationAccessStateAttributes extends Optional<IUserApplicationAccessState, "id"> {}

interface UserApplicationAccessStateInstance
  extends Model<IUserApplicationAccessState, IUserApplicationAccessStateAttributes>,
  IUserApplicationAccessState {}

const UserApplicationAccessState = sequelize.define<UserApplicationAccessStateInstance>("user_application_access_state", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_name: {
    type: STRING,
  },
  role_id: {
    type: INTEGER,
  },
  last_accessed_at: {
    type: DATE,
  }
});

export default UserApplicationAccessState;