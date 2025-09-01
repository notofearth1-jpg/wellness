import { INTEGER, STRING, Model, Optional, DATE, NUMBER, JSON, DECIMAL } from 'sequelize';

import sequelize from '../config/dbContext';

interface ILibraryDirectories {
  id: number;
  directory_name: string;
  description: string;
  duration: number;
  parent_directory_id: number;
  is_premium: number;
  course_price: number | null;
  course_discounted_price: number | null;
  status: number;
  is_public: number;
  is_active: '1' | '0';
  deleted: string;
  created_date: Date;
  modified_date: Date | null;
  created_by: number;
  modified_by: number | null;
  is_course_specific: string;
  cover_image_path: string | null;
  root_directory_id: number | null;
}

export interface IDirectoryChildren {
  p_id: number;
  parent_directory_id: number;
  name: string;
  status: number;
  is_public: '1' | '0';
  is_active: '1' | '0';
  deleted: '1' | '0';
  is_directory: '1' | '0';
  has_duplicate: '1' | '0';
  can_restore: '1' | '0';
}

interface ILibraryDirectoriesAttributes extends Optional<ILibraryDirectories, 'id'> {}

interface ILibraryDirectoriesInstance
  extends Model<ILibraryDirectories, ILibraryDirectoriesAttributes>,
    ILibraryDirectories {}

const LibraryDirectories = sequelize.define<ILibraryDirectoriesInstance>('library_directories', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  directory_name: {
    type: STRING,
    validate: {
      len: [1, 50],
    },
    allowNull: false,
  },
  description: {
    type: STRING,
  },
  duration: {
    type: INTEGER,
  },
  parent_directory_id: {
    type: NUMBER,
    references: {
      model: 'LibraryDirectories',
      key: 'id',
    },
  },
  is_premium: {
    type: INTEGER,
  },
  course_price: {
    type: DECIMAL,
  },
  course_discounted_price: {
    type: DECIMAL,
  },
  status: {
    type: INTEGER,
    allowNull: false,
  },
  is_public: {
    type: INTEGER,
  },
  is_course_specific: {
    type: STRING,
  },
  cover_image_path: {
    type: STRING,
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
});

export default LibraryDirectories;
