import { INTEGER, Model, Optional, DECIMAL, DATE } from 'sequelize';

import sequelize from '../config/dbContext';

interface ITDSRate {
  id: number;
  amount: number;
  rate: number;
  created_date: Date;
  modified_date: Date | null;
}

interface ITDSRateAttributes extends Optional<ITDSRate, 'id'> {}

interface ITDSRateInstance extends Model<ITDSRate, ITDSRateAttributes>, ITDSRate {}

const TDSRate = sequelize.define<ITDSRateInstance>('tds_rates', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  amount: {
    type: DECIMAL,
  },
  rate: {
    type: DECIMAL,
  },
  created_date: {
    type: DATE,
  },
  modified_date: {
    type: DATE,
  },
});

export default TDSRate;
