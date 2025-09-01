import { STRING, Model } from "sequelize";

import sequelize from "../../config/dbContext";

interface ITable {
  table_catalog: string;
  table_schema: string;
  table_name: string;
  table_type: string;
}

interface ITableAttributes {}

interface TableInstance extends Model<ITable, ITableAttributes>, ITable {}

const Table = sequelize.define<TableInstance>(
  "tables",
  {
    table_catalog: {
      type: STRING,
    },
    table_schema: {
      type: STRING,
    },
    table_name: {
      type: STRING,
    },
    table_type: {
      type: STRING,
    },
  },
  { schema: "information_schema" }
);

Table.removeAttribute("id");
export default Table;
