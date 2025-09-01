import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  GetAllSystemConfigurations,
  GetSystemConfigurationsByKey,
  SystemConfigurationUpdate,
  createUserPreferenceThemeFn,
  getUserThemeFn,
} from '../controllers/system-configurations.controller';

export default (app: Router) => {
  app.get('/menu-config/:id', [authentication, authorization], GetAllSystemConfigurations);
  app.get(
    '/system-configurations/:config_key',
    [authentication, authorization],
    GetSystemConfigurationsByKey
  );
  app.put('/system-configurations', [authentication, authorization], SystemConfigurationUpdate);
  app.get('/theme', [authentication, authorization], getUserThemeFn);
  app.post('/theme', [authentication, authorization], createUserPreferenceThemeFn);
  app.get('/sc/:config_key', [authentication], GetSystemConfigurationsByKey);
};
