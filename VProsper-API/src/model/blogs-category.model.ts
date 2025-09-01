import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IBlogCategory {
  id: number;
  category_title: string;
  category_meta_title: string;
  parent_category_id: number;
  slug: string;
  is_active: string | null;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IBlogCategoryAttributes extends Optional<IBlogCategory, 'id'> {}

interface BlogCategoryInstance
  extends Model<IBlogCategory, IBlogCategoryAttributes>,
    IBlogCategory {}

const BlogCategory = sequelize.define<BlogCategoryInstance>('blog_category', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  category_title: {
    type: STRING,
  },
  category_meta_title: {
    type: STRING,
  },
  parent_category_id: {
    type: INTEGER,
  },
  slug: {
    type: STRING,
  },
  is_active: {
    type: STRING,
  },
  deleted: {
    type: INTEGER,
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

BlogCategory.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
BlogCategory.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default BlogCategory;
