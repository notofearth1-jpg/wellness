import { INTEGER, STRING, Model, Optional, DATE, BOOLEAN } from 'sequelize';

import sequelize from '../config/dbContext';
import AppUser from './app-user.model';
import Highlights from './highlights.model';

interface IHighlightReview {
  id: number;
  comments: string;
  liked: number;
  review_date: Date;
  user_id: number;
  highlight_id: number;
}

interface IHighlightReviewAttributes extends Optional<IHighlightReview, 'id'> {}

interface IHighlightReviewInstance
  extends Model<IHighlightReview, IHighlightReviewAttributes>,
    IHighlightReview {}

const HighlightReview = sequelize.define<IHighlightReviewInstance>('highlight_review', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  comments: {
    type: STRING,
    validate: {
      len: [1, 1000], // Specify the minimum and maximum length
    },
    allowNull: true,
  },
  liked: {
    type: INTEGER,
  },
  review_date: {
    type: DATE,
  },
  highlight_id: {
    type: INTEGER,
    references: {
      model: Highlights,
      key: 'id',
    },
    allowNull: false,
  },
  user_id: {
    type: INTEGER,
    references: {
      model: AppUser,
      key: 'id',
    },
    allowNull: false,
  },
});
HighlightReview.belongsTo(AppUser, { foreignKey: 'user_id' });
HighlightReview.belongsTo(Highlights, { foreignKey: 'highlight_id' });

export default HighlightReview;
