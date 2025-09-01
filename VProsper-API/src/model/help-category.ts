import { INTEGER, STRING, Model, Optional, JSON, DATE, FLOAT, DECIMAL } from 'sequelize';
import sequelize from '../config/dbContext';

interface IHelpCategory {
  id: number;
  category_title: string;
  display_sequence: number;
  is_active: string | null;
  deleted: string | null;
}

interface IHelpCategoryAttributes extends Optional<IHelpCategory, 'id'> {}

interface HelpCategoryInstance extends Model<IHelpCategory, IHelpCategoryAttributes>, IHelpCategory {}

const HelpCategory = sequelize.define<HelpCategoryInstance>('help_category', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  category_title:{
    type: STRING
  },
  display_sequence:{
    type : DECIMAL
  },
  is_active:{
    type: STRING
  },
  deleted:{
    type: STRING
  }
});

export default HelpCategory;
