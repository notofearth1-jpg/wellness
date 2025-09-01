import { markReadGrievanceConversationFn } from './../controllers/grievance.controller';
import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateGrievanceFn,
  GetAllGrievancesFn,
  GetGrievanceByIdFn,
  UpdateGrievanceFn,
  CreateGrievanceConversationFn,
  UpdateGrievanceConversationFn,
} from '../controllers/grievance.controller';
import { addGrievanceValidator } from '../validators/griveance/griveance.validator';

export default (app: Router) => {
  app.get('/grievances', [authentication], GetAllGrievancesFn);
  app.get('/grievances/:id', [authentication], GetGrievanceByIdFn);
  app.post('/grievances', [authentication, addGrievanceValidator], CreateGrievanceFn);
  app.put('/grievances/:id', [authentication], UpdateGrievanceFn);
  app.post('/grievances-conversation', [authentication], CreateGrievanceConversationFn);
  app.put('/grievances-conversation/:id', [authentication], UpdateGrievanceConversationFn);
  app.post('/mark-read-grievances/:id', [authentication], markReadGrievanceConversationFn);
};
