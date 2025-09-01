import { INTEGER, STRING, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IBloodGroup {
  id: number;
  blood_group: string;
}

interface IBloodGroupAttributes extends Optional<IBloodGroup, 'id'> {}

interface BloodGroupInstance extends Model<IBloodGroup, IBloodGroupAttributes>, IBloodGroup {}

const BloodGroup = sequelize.define<BloodGroupInstance>('blood_groups', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  blood_group: {
    type: STRING,
  },
});

export default BloodGroup;
