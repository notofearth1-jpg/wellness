import { STRING, Model, Optional, UUIDV1, DATE, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import { PAYMENT_ENTITY_TYPE_ENUM } from '../utils/app-enumeration';

interface IPgApiRequestResponse {
  id: string;
  entity_id: number;
  entity_type: PAYMENT_ENTITY_TYPE_ENUM;
  pg_request: object | null;
  pg_request_dt: Date;
  pg_response: object | null;
  pg_response_dt: Date;
}

interface IPgApiRequestResponseAttributes extends Optional<IPgApiRequestResponse, 'id'> {}

interface IPgApiRequestResponseInstance
  extends Model<IPgApiRequestResponse, IPgApiRequestResponseAttributes>,
    IPgApiRequestResponse {}

const PgApiRequestResponse = sequelize.define<IPgApiRequestResponseInstance>(
  'pg_api_request_response',
  {
    id: {
      type: UUIDV1,
      primaryKey: true,
      autoIncrement: true,
    },
    entity_type: {
      type: STRING,
    },
    entity_id: {
      type: STRING,
    },
    pg_request: {
      type: JSON,
    },
    pg_request_dt: {
      type: DATE,
    },
    pg_response: {
      type: JSON,
    },
    pg_response_dt: {
      type: DATE,
    },
  }
);

export default PgApiRequestResponse;
