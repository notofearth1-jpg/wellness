import { INTEGER, STRING, Model, Optional, DATE, NUMBER, JSON } from 'sequelize';

import sequelize from '../config/dbContext';

interface ILibraryContent {
  id: number;
  title: string;
  is_premium: number;
  content_price: number;
  content_discounted_price: number;
  description: string;
  duration: number;
  content_tags: [];
  status: number;
  file_type: number;
  file_path: string;
  is_public: number;
  is_active: '1' | '0';
  deleted: string;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
  root_directory_id: number | null;
  is_course_specific: string;
}

interface ILibraryContentAttributes extends Optional<ILibraryContent, 'id'> {}

interface ILibraryContentInstance
  extends Model<ILibraryContent, ILibraryContentAttributes>,
    ILibraryContent {}

const LibraryContent = sequelize.define<ILibraryContentInstance>('library_content', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: STRING,
    allowNull: false,
  },
  is_premium: {
    type: INTEGER,
  },
  content_price: {
    type: NUMBER,
  },
  content_discounted_price: {
    type: NUMBER,
  },
  description: {
    type: STRING,
  },
  duration: {
    type: NUMBER,
  },
  content_tags: {
    type: JSON,
  },
  status: {
    type: INTEGER,
    allowNull: false,
  },
  file_type: {
    type: INTEGER,
    allowNull: false,
  },
  file_path: { type: STRING, allowNull: false },
  is_public: {
    type: INTEGER,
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
  root_directory_id: {
    type: INTEGER,
  },
  is_course_specific: {
    type: INTEGER,
  },
});

export default LibraryContent;
