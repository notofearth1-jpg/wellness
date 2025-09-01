import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';

interface IntervalUnitTypes {
  id: number;
  unit_type_text: string;
  is_active: string | null;
  deleted: string | null;
  created_date: Date;
  modified_date: Date | null;
  unit_config_value: string;
}

interface IntervalUnitTypesAttributes extends Optional<IntervalUnitTypes, 'id'> {}

export interface IntervalUnitTypesInstance
  extends Model<IntervalUnitTypes, IntervalUnitTypesAttributes>,
    IntervalUnitTypes {}

const IntervalUnitTypes = sequelize.define<IntervalUnitTypesInstance>('interval_unit_types', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  unit_type_text: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_date: {
    type: DATE,
    allowNull: true,
  },
  unit_config_value: {
    type: STRING,
  },
});

export default IntervalUnitTypes;
