import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import Blogs from './blogs.model';
import HashTags from './hash-tags.model';

interface IBlogTags {
  id: number;
  blog_id: number;
  hash_tag_id: number;
  deleted: string | null;
  created_by: number;
  modified_by: number | null;
  created_date: Date;
  modified_date: Date | null;
}

interface IBlogTagsAttributes extends Optional<IBlogTags, 'id'> {}

interface BlogTagsInstance extends Model<IBlogTags, IBlogTagsAttributes>, IBlogTags {}

const BlogTags = sequelize.define<BlogTagsInstance>('blog_tags', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  blog_id: {
    type: INTEGER,
    references: {
      model: Blogs,
      key: 'id',
    },
  },
  hash_tag_id: {
    type: INTEGER,
    references: {
      model: HashTags,
      key: 'id',
    },
  },
  deleted: {
    type: STRING,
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

BlogTags.belongsTo(Blogs, { foreignKey: 'blog_id' });
Blogs.hasMany(BlogTags, { foreignKey: 'blog_id' });
BlogTags.belongsTo(HashTags, { foreignKey: 'hash_tag_id' });

export default BlogTags;
