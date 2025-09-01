import { INTEGER, STRING, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface ILanguage {
  id: number;
  language_title: string;
}

interface ILanguageAttributes extends Optional<ILanguage, "id"> {}

interface LanguageInstance
  extends Model<ILanguage, ILanguageAttributes>,
    ILanguage {}

const Language = sequelize.define<LanguageInstance>("languages", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  language_title: {
    type: STRING,
  },
});

export default Language;
