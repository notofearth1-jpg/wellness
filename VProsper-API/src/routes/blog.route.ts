import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  CreateBlog,
  DeleteBlog,
  GetMyBlogs,
  UpdateBlog,
  createBlogReviewFn,
} from '../controllers/blog.controller';
import { addBlogRulesValidator } from '../validators/blog/blog.validator';

export default (app: Router) => {
  app.post('/blog', [authentication, authorization, addBlogRulesValidator], CreateBlog);
  app.put('/blog/:id', [authentication, authorization], UpdateBlog);
  app.delete('/blog/:id', [authentication, authorization], DeleteBlog);
  app.post('/blog/:blog_id/review', [authentication, authorization], createBlogReviewFn);
  app.get('/my-blog', [authentication, authorization], GetMyBlogs);
};
