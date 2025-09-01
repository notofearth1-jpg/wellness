import { INTEGER, STRING, Model, Optional, JSON, DATE } from 'sequelize';

import sequelize from '../config/dbContext';
import BlogTags from './blog-tags.model';

interface IHashTags {
  id: number;
  tag_title: string;
  meta_title: string;
  created_by: number;
  modified_by: number | null;
  created_date: Date;
  modified_date: Date | null;
}

interface IHashTagsAttributes extends Optional<IHashTags, 'id'> {}

interface HashTagsInstance extends Model<IHashTags, IHashTagsAttributes>, IHashTags {}

const HashTags = sequelize.define<HashTagsInstance>('hash_tags', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  tag_title: {
    type: STRING,
  },
  meta_title: {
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

export default HashTags;
