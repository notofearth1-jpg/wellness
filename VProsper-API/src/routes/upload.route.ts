import { Router } from 'express';
import {
  generatePresignedUrlFn,
  removeImageServiceFn,
  uploadImageFn,
} from '../controllers/upload.controller';
import { authentication, authorization } from '../middlewares/authenticate';

export default (app: Router) => {
  app.post('/upload-image', [authentication, authorization], uploadImageFn);
  app.get('/vppsobj/:fp', [authentication], generatePresignedUrlFn);
  app.delete('/remove-image/:fp', [authentication, authorization], removeImageServiceFn);
};
