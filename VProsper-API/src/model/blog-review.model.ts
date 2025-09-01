import { INTEGER, Model, Optional, JSON, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Blogs from './blogs.model';

interface IBlogReview {
  id: number;
  blog_id: number;
  user_id: number;
  liked: string;
  review_date: Date;  
}

interface IBlogReviewAttributes extends Optional<IBlogReview, 'id'> {}

interface BlogsReviewInstance extends Model<IBlogReview, IBlogReviewAttributes>, IBlogReview {
  blog_tags: any;
}

const BlogReview = sequelize.define<BlogsReviewInstance>('blog_review', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  blog_id:{
    type: INTEGER        
  },
  user_id:{
    type: INTEGER        
  },
  liked: {
    type: INTEGER,
  },
  review_date: {
    type: DATE,
  }
});

BlogReview.belongsTo(AppUser, { foreignKey: 'user_id', as: 'LB' });
BlogReview.belongsTo(Blogs, { foreignKey: 'blog_id', as: 'BLG' });

export default BlogReview;
