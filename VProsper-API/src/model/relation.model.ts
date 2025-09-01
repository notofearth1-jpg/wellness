import { INTEGER, STRING, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface IRelation {
  id: number;
  relation_title: string;
}

interface IRelationAttributes extends Optional<IRelation, "id"> {}

interface RelationInstance
  extends Model<IRelation, IRelationAttributes>,
    IRelation {}

const Relation = sequelize.define<RelationInstance>("relations", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  relation_title: {
    type: STRING,
  },
});

export default Relation;
