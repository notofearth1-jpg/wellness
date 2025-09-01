import { INTEGER, STRING, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface IGenderIdentity {
  id: number;
  gender_title: string;
}

interface IGenderIdentityAttributes extends Optional<IGenderIdentity, "id"> {}

interface GenderIdentityInstance
  extends Model<IGenderIdentity, IGenderIdentityAttributes>,
    IGenderIdentity {}

const GenderIdentity = sequelize.define<GenderIdentityInstance>(
  "gender_identity",
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    gender_title: {
      type: STRING,
    },
  }
);

export default GenderIdentity;
