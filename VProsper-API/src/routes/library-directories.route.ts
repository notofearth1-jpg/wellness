import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveInActiveLibraryDirectory,
  CreateLibraryDirectory,
  DeleteLibraryDirectory,
  GetAllLibraryDirectory,
  GetLibraryDirectoryById,
  UpdateLibraryDirectory,
  libraryDirectoryPaymentSummaryFn,
} from '../controllers/library-directories.controller';

export default (app: Router) => {
  app.get('/ld', [authentication, authorization], GetAllLibraryDirectory);
  app.get('/ld/:id', [authentication, authorization], GetLibraryDirectoryById);
  app.put('/ld/:id', [authentication, authorization], UpdateLibraryDirectory);
  app.post('/ld', [authentication, authorization], CreateLibraryDirectory);
  app.delete('/ld/:id', [authentication, authorization], DeleteLibraryDirectory);
  app.post('/ld/:id', [authentication, authorization], ActiveInActiveLibraryDirectory);
  app.get(
    '/ld/:id/payment_summary',
    [authentication, authorization],
    libraryDirectoryPaymentSummaryFn
  );
};
