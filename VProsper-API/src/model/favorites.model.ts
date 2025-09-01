import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';

export enum FavoritesType {
  Services = 1,
  Library = 2,
}

interface IFavorites {
  id: number;
  user_id: number;
  entity_id: number;
  entity_type: FavoritesType;
  is_fav: string | null;
  is_directory: string | null;
  favorite_marked_date: Date | null;
}

interface IFavoritesAttributes extends Optional<IFavorites, 'id'> {}

interface FavoritesInstance extends Model<IFavorites, IFavoritesAttributes>, IFavorites {}

const Favorites = sequelize.define<FavoritesInstance>('favorites', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: INTEGER,
  },
  entity_type: {
    type: INTEGER,
    validate: {
      isIn: [Object.values(FavoritesType)],
    },
  },
  entity_id: {
    type: INTEGER,
  },
  favorite_marked_date: {
    type: DATE,
  },

  is_directory: {
    type: STRING,
  },
  is_fav: {
    type: INTEGER,
  },
});

export default Favorites;
