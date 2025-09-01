import { INTEGER, STRING, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IAction {
  id: number;
  action_title: string;
}

interface IActionAttributes extends Optional<IAction, 'id'> {}

interface ActionInstance extends Model<IAction, IActionAttributes>, IAction {}

const Action = sequelize.define<ActionInstance>('actions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  action_title: {
    type: STRING,
  },
});

export default Action;
