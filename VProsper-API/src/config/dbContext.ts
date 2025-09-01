import { Sequelize } from 'sequelize-typescript';
import {
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  DB_PORT,
  DB_TIMEZONE,
  DB_USERNAME,
  SSL_REQUIRED,
} from './env.var';

const dbContext = new Sequelize(DB_NAME, DB_USERNAME, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect:
    'postgres' /* one of 'mysql' | 'postgres' | 'sqlite' | 'mariadb' | 'mssql' | 'db2' | 'snowflake' | 'oracle' */,
  define: {
    freezeTableName: true, //use singular table name.  Sequelize will infer the table name to be equal to the model name, without any modifications
    timestamps: false, // I do not want timestamp fields by default
  },
  dialectOptions: {
    ...(SSL_REQUIRED && {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    }),
    useUTC: true, //for reading from database
  },
  timezone: DB_TIMEZONE,
  // logging: false // To log the query on terminal which is created by sequelize to fetch data from db
});

dbContext
  .authenticate()
  .then(() => {
    console.log('Connection has been established successfully.');
  })
  .catch((err) => {
    console.error('Unable to connect to the database:', err);
  });

export default dbContext;
