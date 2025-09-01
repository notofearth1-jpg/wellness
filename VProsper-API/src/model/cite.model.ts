import { INTEGER, STRING, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';
import State from './state.model';

interface ICites {
  id: number;
  state_id: number;
  city_name: string;
}

interface IStateAttributes extends Optional<ICites, 'id'> {}

interface CiteInstance extends Model<ICites, IStateAttributes>, ICites {}

const City = sequelize.define<CiteInstance>('cities', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  city_name: {
    type: STRING,
  },
  state_id: {
    type: INTEGER,
  },
});

City.belongsTo(State, { as: 'ST', foreignKey: 'state_id' });

export default City;
