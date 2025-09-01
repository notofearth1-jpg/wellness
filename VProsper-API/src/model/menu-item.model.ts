import { INTEGER, STRING, Model, Optional } from 'sequelize';

import sequelize from '../config/dbContext';

interface IMenuItem {
  id: number;
  menu_title: string;
  parent_menu_item_id: number | null;
  nav_path: string;
  sequence: number;
  menu_location: number;
}

interface IMenuItemAttributes extends Optional<IMenuItem, 'id'> {}

interface MenuItemInstance extends Model<IMenuItem, IMenuItemAttributes>, IMenuItem {}

const MenuItem = sequelize.define<MenuItemInstance>('menu_items', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  menu_title: {
    type: STRING,
  },
  parent_menu_item_id: {
    type: INTEGER,
  },
  nav_path: {
    type: STRING,
  },
  sequence: {
    type: INTEGER,
  },
  menu_location: {
    type: INTEGER,
  },
});

export default MenuItem;
