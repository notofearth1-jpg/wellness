import { Model, Optional, UUIDV1, DATE, JSON } from 'sequelize';

import sequelize from '../config/dbContext';

interface IPgWhRequest {
  id: string;
  wh_request: object | null;
  wh_request_dt: Date;
}

interface IPgWhRequestAttributes extends Optional<IPgWhRequest, 'id'> {}

interface IPgWhRequestInstance extends Model<IPgWhRequest, IPgWhRequestAttributes>, IPgWhRequest {}

const PgWhRequest = sequelize.define<IPgWhRequestInstance>('pg_wh_request', {
  id: {
    type: UUIDV1,
    primaryKey: true,
    autoIncrement: true,
  },
  wh_request: {
    type: JSON,
  },
  wh_request_dt: {
    type: DATE,
  },
});

export default PgWhRequest;
