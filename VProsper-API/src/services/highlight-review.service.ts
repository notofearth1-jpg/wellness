import Highlights from '../model/highlights.model';
import { Request } from 'express';
import { getLocalDate, resError, resSuccess } from '../utils/shared-functions';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  HIGHLIGHTREVIEW_CREATED_SUCCESSFULLY,
  HIGHTLIGHT_NOT_FOUND,
  ID_IS_REQUIRED,
  UPDATED_SUCCESSFULLY,
} from '../utils/app-messages';
import HighlightReview from '../model/highlight-review.model';

export const createHighlightReview = async (req: Request) => {
  try {
    const { comments, liked, highlight_id } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);
    let findHighlight = await Highlights.findByPk(highlight_id);
    if (!findHighlight) {
      return resError({
        message: HIGHTLIGHT_NOT_FOUND,
      });
    }
    const hightLightReviewPayload = {
      comments: comments,
      liked: liked,
      review_date: getLocalDate(),
      user_id: tokenRes.id,
      highlight_id: highlight_id,
    };
    const createHighlightReview = await HighlightReview.create(hightLightReviewPayload);
    return resSuccess({
      message: HIGHLIGHTREVIEW_CREATED_SUCCESSFULLY,
      data: createHighlightReview,
    });
  } catch (error) {
    throw error;
  }
};

export const updateHighlightReview = async (req: Request) => {
  try {
    const highlightReviewId = req.params.id;
    const { comments, liked } = req.body;
    if (!highlightReviewId) {
      return resError({
        message: ID_IS_REQUIRED,
      });
    }
    const existingHighlight = await HighlightReview.findByPk(highlightReviewId);
    if (!existingHighlight) {
      return resError({
        message: HIGHTLIGHT_NOT_FOUND,
      });
    }
    let updatedHighlightReviewPayload = {
      comments: comments || existingHighlight?.dataValues?.comments,
      liked: liked || existingHighlight?.dataValues?.liked,
      review_date: getLocalDate() || existingHighlight?.dataValues?.review_date,
    };
    const updateHighLightReview = await HighlightReview.update(updatedHighlightReviewPayload, {
      where: {
        id: highlightReviewId,
      },
    });
    return resSuccess({
      message: UPDATED_SUCCESSFULLY,
      data: updateHighLightReview,
    });
  } catch (error) {
    throw error;
  }
};
