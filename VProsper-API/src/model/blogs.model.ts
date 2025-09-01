import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import BlogTags from './blog-tags.model';
import AppUser from './app-user.model';

interface IBlogs {
  blog_tags?: any;
  id: number;
  blog_title: string;
  blog_meta_title: string;
  blog_content: string;
  slug: string;
  published: string | null;
  publish_date: Date;
  expiry_date: Date;
  blog_categories: [];
  post_anonymously: string | null;
  cover_image: string;
  deleted: string | null;
  created_by: number;
  created_date: Date;
  modified_by: number | null;
  modified_date: Date | null;
}

interface IBlogsAttributes extends Optional<IBlogs, 'id'> {}

interface BlogsInstance extends Model<IBlogs, IBlogsAttributes>, IBlogs {
  blog_tags: any;
}

const Blogs = sequelize.define<BlogsInstance>('blogs', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  blog_title: {
    type: STRING,
  },
  blog_meta_title: {
    type: STRING,
  },
  blog_content: {
    type: STRING,
  },
  slug: {
    type: STRING,
  },
  published: {
    type: STRING,
  },
  publish_date: {
    type: DATE,
  },
  expiry_date: {
    type: DATE,
  },
  blog_categories: {
    type: JSON,
  },
  post_anonymously: {
    type: STRING,
  },
  cover_image: {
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

Blogs.belongsTo(AppUser, { foreignKey: 'created_by', as: 'CB' });
Blogs.belongsTo(AppUser, { foreignKey: 'modified_by', as: 'MB' });

export default Blogs;
