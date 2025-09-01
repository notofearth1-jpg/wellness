import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveInActiveLibraryContent,
  CreateLibraryContent,
  DeleteLibraryContent,
  GetAllLibraryContent,
  GetLibraryContentByDirectory,
  GetLibraryContentById,
  SearchLibraryContent,
  UpdateLibraryContent,
  getLibDirectoryHierarchyFn,
  libraryContentPaymentSummaryFn,
} from '../controllers/library-content.controller';

export default (app: Router) => {
  app.get('/lc', [authentication, authorization], GetAllLibraryContent);
  app.get('/lc/:id', [authentication, authorization], GetLibraryContentById);
  app.post('/lc', [authentication, authorization], CreateLibraryContent);
  app.put('/lc/:id', [authentication, authorization], UpdateLibraryContent);
  app.delete('/lc/:id', [authentication, authorization], DeleteLibraryContent);
  app.post('/lc/:id', [authentication, authorization], ActiveInActiveLibraryContent);
  app.get(
    '/lc/:id/payment_summary',
    [authentication, authorization],
    libraryContentPaymentSummaryFn
  );
  app.get('/lib', [authentication, authorization], SearchLibraryContent);
  app.get('/lib/:id', [authentication, authorization], GetLibraryContentByDirectory);
  app.get('/lib-hierarchy/:id', [authentication, authorization], getLibDirectoryHierarchyFn);
};
