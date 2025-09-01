import { INTEGER, STRING, DATE, SMALLINT, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface IInterest {
  id: number;
  interest_title: string;
  is_active: string;
  deleted: string;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IInterestAttributes extends Optional<IInterest, "id"> {}

interface InterestInstance
  extends Model<IInterest, IInterestAttributes>,
    IInterest {}

const Interest = sequelize.define<InterestInstance>("interest", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  interest_title: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: STRING,
  },
  created_by: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_by: {
    type: INTEGER,
  },
  modified_date: {
    type: DATE,
    allowNull: true,
  },
});

export default Interest;
