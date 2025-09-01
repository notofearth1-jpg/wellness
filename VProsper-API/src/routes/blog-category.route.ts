import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  ActiveBlogCategory,
  CreateBlogCategory,
  DeleteBlogCategory,
  GetAllBlogCategories,
  GetBlogCategoryById,
  UpdateBlogCategory,
} from '../controllers/blog-category.controller';

export default (app: Router) => {
  app.post('/blog-category', [authentication, authorization], CreateBlogCategory);
  app.get('/blog-category/:id', [authentication, authorization], GetBlogCategoryById);
  app.put('/blog-category/:id', [authentication, authorization], UpdateBlogCategory);
  app.delete('/blog-category/:id', [authentication, authorization], DeleteBlogCategory);
  app.post('/active-blogCategory/:id', [authentication, authorization], ActiveBlogCategory);
};
