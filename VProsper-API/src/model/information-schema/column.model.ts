import { STRING, Model } from "sequelize";

import sequelize from "../../config/dbContext";

interface IColumn {
  table_catalog: string;
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
}

interface IColumnAttributes {}

interface ColumnInstance extends Model<IColumn, IColumnAttributes>, IColumn {}

const Column = sequelize.define<ColumnInstance>(
  "columns",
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
    column_name: {
      type: STRING,
    },
    data_type: {
      type: STRING,
    },
  },
  { schema: "information_schema" }
);

Column.removeAttribute("id");
export default Column;
