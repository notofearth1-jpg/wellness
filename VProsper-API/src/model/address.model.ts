import { INTEGER, STRING, DATE, SMALLINT, Model, Optional, NUMBER, DECIMAL } from 'sequelize';

import sequelize from '../config/dbContext';
import Country from './country.model';
import State from './state.model';

interface IAddress {
  id: number;
  app_user_id: number;
  address_line_1: string | null;
  address_line_2: string | null;
  address_line_3: string | null;
  city?: string;
  state_id: number;
  country_id: number;
  postcode: string;
  is_default: string;
  deleted: string;
  created_by: number;
  address_label: string | null;
  created_date: Date;
  latitude?: number;
  longitude?: number;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IAddressAttributes extends Optional<IAddress, 'id'> {}

export interface IAddressInstance extends Model<IAddress, IAddressAttributes>, IAddress {}

const Address = sequelize.define<IAddressInstance>('address', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  app_user_id: {
    type: INTEGER,
  },
  address_line_1: {
    type: STRING,
  },
  address_line_2: {
    type: STRING,
  },
  address_line_3: {
    type: STRING,
  },
  city: {
    type: STRING,
  },
  state_id: {
    type: INTEGER,
  },
  country_id: {
    type: INTEGER,
  },
  postcode: {
    type: STRING,
  },
  address_label: {
    type: STRING,
  },
  is_default: {
    type: STRING,
  },
  latitude: {
    type: DECIMAL,
  },
  longitude: {
    type: DECIMAL,
  },
  deleted: {
    type: INTEGER,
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

Country.hasMany(Address, {
  sourceKey: 'id',
  foreignKey: 'country_id',
  as: 'address',
});

Address.belongsTo(Country, { foreignKey: 'country_id', as: 'country' });

State.hasMany(Address, {
  sourceKey: 'id',
  foreignKey: 'state_id',
  as: 'address',
});

Address.belongsTo(State, { foreignKey: 'state_id', as: 'state' });

export default Address;
