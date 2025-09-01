import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createHighlightReview, updateHighlightReview } from '../services/highlight-review.service';

export const CreateHighlightReview: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createHighlightReview(req), 'createHighlightReview');
};

export const UpdateHighlightReview: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateHighlightReview(req), 'updateHighlightReview');
};
