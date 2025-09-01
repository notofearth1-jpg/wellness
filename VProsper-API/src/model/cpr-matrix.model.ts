import { STRING, Model, Optional, UUID, DATE } from 'sequelize';
import sequelize from '../config/dbContext';

interface ICprMatrix {
  id: number;
  sec_key: string;
  cc_key: string;
  cc_iv: string;
  created_date: Date;
}

interface ICprMatrixAttributes extends Optional<ICprMatrix, 'id'> {}

interface ICprMatrixInstance extends Model<ICprMatrix, ICprMatrixAttributes>, ICprMatrix {}

const CprMatrix = sequelize.define<ICprMatrixInstance>('cpr_matrix', {
  id: {
    type: UUID,
    primaryKey: true,
    autoIncrement: true,
  },
  sec_key: {
    type: STRING,
  },
  cc_key: {
    type: STRING,
  },
  cc_iv: {
    type: STRING,
  },
  created_date: {
    type: DATE,
  },
});

export default CprMatrix;
