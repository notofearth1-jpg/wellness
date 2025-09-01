import { INTEGER, STRING, Model, Optional, JSON, DATE, UUIDV1 } from 'sequelize';
import sequelize from '../config/dbContext';

interface IIpRequestLog {
  id: number;
  endpoint: string;
  ip_address:string;
  request_count:number | null;
  updated_time:Date;
}

interface IIpRequestLogAttributes extends Optional<IIpRequestLog, 'id'> {}

interface RequestLogInstance extends Model<IIpRequestLog, IIpRequestLogAttributes>, IIpRequestLog {}

const IpRequestLog = sequelize.define<RequestLogInstance>('ip_request_logs', {
  id: {
    type: UUIDV1,
    primaryKey: true,
    autoIncrement: true,
  },
  endpoint: {
    type: STRING
  },
  ip_address:{
    type: STRING
  },
  request_count:{
    type : INTEGER
  },
  updated_time:{
    type :DATE
  }
})


export default IpRequestLog;
