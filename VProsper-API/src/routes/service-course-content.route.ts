import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveServiceCourseContent,
  CreateServiceCourseContent,
  DeleteServiceCourseContent,
  GetAllServiceCourseContent,
  GetServiceCourseContentById,
  UpdateServiceCourseContent,
} from '../controllers/service-course-content.controller';

export default (app: Router) => {
  app.post('/service-courseContent', [authentication, authorization], CreateServiceCourseContent);
  app.get('/service-courseContent', [authentication, authorization], GetAllServiceCourseContent);
  app.get(
    '/service-courseContent/:id',
    [authentication, authorization],
    GetServiceCourseContentById
  );
  app.put(
    '/service-courseContent/:id',
    [authentication, authorization],
    UpdateServiceCourseContent
  );
  app.delete(
    '/service-courseContent/:id',
    [authentication, authorization],
    DeleteServiceCourseContent
  );
  app.post(
    '/service-courseContent/:id',
    [authentication, authorization],
    ActiveServiceCourseContent
  );
};
