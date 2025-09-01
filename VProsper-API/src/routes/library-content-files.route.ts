import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateLibraryContentFiles,
  GetAllLibraryContentFiles,
  GetLibraryContentByLibraryContentId,
  GetLibraryContentFilesById,
  UpdateLibraryContentFiles,
} from '../controllers/library-content-files.controller';

export default (app: Router) => {
  app.get('/lcf', [authentication, authorization], GetAllLibraryContentFiles);
  app.get('/lcf/:id', [authentication, authorization], GetLibraryContentFilesById);
  app.get(
    '/lcf/cid/:library_content_id',
    [authentication, authorization],
    GetLibraryContentByLibraryContentId
  );
  app.post('/lcf', [authentication, authorization], CreateLibraryContentFiles);
  app.put('/lcf/:id', [authentication, authorization], UpdateLibraryContentFiles);
};
