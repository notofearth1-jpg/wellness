import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateLibraryDirectoryContent,
  GetAllLibraryDirectoryContent,
  GetLibraryDirectoryContentById,
  GetLibraryDirectoryContentByLibraryDirectoryId,
  UpdateLibraryDirectoryContent,
} from '../controllers/library-directory-content.controller';

export default (app: Router) => {
  app.get('/ldc', [authentication, authorization], GetAllLibraryDirectoryContent);
  app.get('/ldc/:id', [authentication, authorization], GetLibraryDirectoryContentById);
  app.get(
    '/ldc/did/:library_directory_id',
    [authentication, authorization],
    GetLibraryDirectoryContentByLibraryDirectoryId
  );
  app.post('/ldc', [authentication, authorization], CreateLibraryDirectoryContent);
  app.put('/ldc/:id', [authentication, authorization], UpdateLibraryDirectoryContent);
};
