import { INTEGER, STRING, Model, Optional } from "sequelize";

import sequelize from "../config/dbContext";

interface ICountry {
  id: number;
  country_name: string;
  iso_2: string;
  iso_3: string;
  timezone: number;
  isd_code: number;
  phone_format: string;
  currency: string;
  flag_icon: string;
}

interface ICountryAttributes extends Optional<ICountry, "id"> {}

interface CountryInstance
  extends Model<ICountry, ICountryAttributes>,
    ICountry {}

const Country = sequelize.define<CountryInstance>("countries", {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  country_name: {
    type: STRING,
  },
  iso_2: {
    type: STRING,
  },
  iso_3: {
    type: STRING,
  },
  timezone: {
    type: INTEGER,
  },
  isd_code: {
    type: INTEGER,
  },
  phone_format: {
    type: STRING,
  },
  currency: {
    type: STRING,
  },
  flag_icon: {
    type: STRING,
  },
});

export default Country;
