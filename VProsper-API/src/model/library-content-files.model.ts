import { INTEGER, STRING, Model, Optional, DATE, NUMBER, JSON } from 'sequelize';

import sequelize from '../config/dbContext';
import LibraryContent from './library-content.model';

interface ILibraryContentFiles {
  id: number;
  library_content_id: number;
  file_type: number;
  file_path: string;
  created_date: Date;
  modified_date: Date;
  created_by: number;
  modified_by: number;
}

interface ILibraryContentFilesAttributes extends Optional<ILibraryContentFiles, 'id'> {}

interface ILibraryContentFilesInstance
  extends Model<ILibraryContentFiles, ILibraryContentFilesAttributes>,
    ILibraryContentFiles {}

const LibraryContentFiles = sequelize.define<ILibraryContentFilesInstance>(
  'library_content_files',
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
    file_type: {
      type: NUMBER,
    },
    file_path: {
      type: STRING,
      validate: {
        len: [1, 500],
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
LibraryContentFiles.belongsTo(LibraryContent, { foreignKey: 'library_content_id' });

export default LibraryContentFiles;
