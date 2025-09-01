import { INTEGER, STRING, Model, Optional, DATE, BOOLEAN } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface ISearchHistory {
  id: number;
  search_text: string;
  search_date: Date;
  user_id: number;
  search_category: number;
  entity_record_id: number;
}

interface ISearchHistoryAttributes extends Optional<ISearchHistory, 'id'> {}

interface ISearchHistoryInstance
  extends Model<ISearchHistory, ISearchHistoryAttributes>,
    ISearchHistory {}

const SearchHistory = sequelize.define<ISearchHistoryInstance>('search_history', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  search_text: {
    type: STRING,
    validate: {
      len: [1, 255],
    },
    allowNull: false,
  },
  search_date: {
    type: DATE,
  },
  user_id: {
    type: INTEGER,
    references: {
      model: AppUser,
      key: 'id',
    },
    allowNull: false,
  },
  search_category: {
    type: INTEGER,
  },
  entity_record_id: {
    type: INTEGER,
  }
});
SearchHistory.belongsTo(AppUser, { foreignKey: 'user_id' });

export default SearchHistory;
