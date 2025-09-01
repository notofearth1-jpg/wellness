import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveSystemHelpFn,
  CreateSystemHelpFn,
  DeleteSystemHelpFn,
  GetAllSystemHelpFn,
  GetSystemHelpByIdFn,
  UpdateSystemHelpFn,
} from '../controllers/system-help.controller';
import {
  activeSystemHelpValidator,
  addSystemHelpValidator,
} from '../validators/help/help.validators';

export default (app: Router) => {
  app.post(
    '/system-help',
    [authentication, authorization, addSystemHelpValidator],
    CreateSystemHelpFn
  );
  app.get('/system-help', [authentication, authorization], GetAllSystemHelpFn);
  app.get('/:categoryId/system-help', [authentication, authorization], GetAllSystemHelpFn);
  app.get('/system-help/:id', [authentication, authorization], GetSystemHelpByIdFn);
  app.put('/system-help/:id', [authentication, authorization], UpdateSystemHelpFn);
  app.delete('/system-help/:id', [authentication, authorization], DeleteSystemHelpFn);
  app.post(
    '/system-help-active/:id',
    [authentication, authorization, activeSystemHelpValidator],
    ActiveSystemHelpFn
  );
};
