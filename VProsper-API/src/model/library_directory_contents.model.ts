import { INTEGER, STRING, Model, Optional, DATE, NUMBER, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import LibraryContent from './library-content.model';
import LibraryDirectories from './library-directories.model';

interface ILibraryDirectoryContent {
  id: number;
  library_content_id: number;
  library_directory_id: number;
  created_date: Date;
  modified_date: Date;
  created_by: number;
  modified_by: number;
}

interface ILibraryDirectoryContentAttributes extends Optional<ILibraryDirectoryContent, 'id'> {}

export interface ILibraryDirectoryContentInstance
  extends Model<ILibraryDirectoryContent, ILibraryDirectoryContentAttributes>,
    ILibraryDirectoryContent {}

const LibraryDirectoryContent = sequelize.define<ILibraryDirectoryContentInstance>(
  'library_directory_contents',
  {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    library_content_id: {
      type: NUMBER,
      references: {
        model: LibraryContent,
        key: 'id',
      },
    },
    library_directory_id: {
      type: NUMBER,
      references: {
        model: LibraryDirectories,
        key: 'id',
      },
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
  }
);
LibraryDirectoryContent.belongsTo(LibraryContent, { foreignKey: 'library_content_id' });
LibraryDirectoryContent.belongsTo(LibraryDirectories, { foreignKey: 'library_directory_id' });
LibraryDirectories.hasMany(LibraryDirectoryContent, {
  as: 'ldc',
  foreignKey: 'library_directory_id',
});

export default LibraryDirectoryContent;
