import { INTEGER, STRING, Model, Optional } from "sequelize";
import sequelize from "../config/dbContext";

interface IState {
  id: number;
  country_id: number;
  state_name: string;
  state_code: string;
  timezone: number;
}

interface IStateAttributes extends Optional<IState, "id"> {}

interface StateInstance extends Model<IState, IStateAttributes>, IState {}

const State = sequelize.define<StateInstance>("states", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  country_id: {
    type: INTEGER,
  },
  state_name: {
    type: STRING,
  },
  state_code: {
    type: STRING,
  },
  timezone: {
    type: INTEGER,
  },
});

export default State;
