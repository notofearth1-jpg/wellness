import { INTEGER, STRING, Model, Optional, DATE, BOOLEAN } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IHighlight {
  id: number;
  highlight_text: string;
  cancellation_charge_percentage: number;
  end_date: Date;
  upload_datetime: Date;
  user_id: number;
  is_active: number;
  deleted: string;
  created_date: Date;
  created_by: number;
  modified_date: Date | null;
  modified_by: number | null;
}

interface IHighlightAttributes extends Optional<IHighlight, 'id'> {}

interface IHighlightInstance extends Model<IHighlight, IHighlightAttributes>, IHighlight {}

const Highlights = sequelize.define<IHighlightInstance>('highlights', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  highlight_text: {
    type: STRING,
    validate: {
      len: [1, 30],
    },
  },
  cancellation_charge_percentage: {
    type: INTEGER,
    allowNull: false,
  },
  end_date: {
    type: DATE,
  },
  upload_datetime: {
    type: DATE,
  },
  user_id: {
    type: INTEGER,
    references: {
      model: AppUser,
      key: 'id',
    },
  },
  is_active: {
    type: INTEGER,
    defaultValue: 1,
  },
  deleted: {
    type: INTEGER,
    defaultValue: 0,
  },
  created_by: {
    type: INTEGER,
  },
  modified_by: {
    type: INTEGER,
  },
  created_date: {
    type: DATE,
  },
  modified_date: {
    type: DATE,
  },
});

Highlights.belongsTo(AppUser, { foreignKey: 'user_id' });
Highlights.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
Highlights.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default Highlights;
