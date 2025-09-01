import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activehighlights,
  createHighlights,
  deletehighlights,
  getAllhighlights,
  gethighlightsById,
  updateHighlights,
} from '../services/highlights.service';

export const CreateHighlights: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createHighlights(req), 'createHighlights');
};

export const GetAllHighlights: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllhighlights(req), 'getAllHighlights');
};

export const GetHighlightsById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, gethighlightsById(req), 'getHighlightsById');
};

export const UpdateHighlights: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateHighlights(req), 'updateHighlights');
};
export const ActiveInActiveHighlights: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activehighlights(req), 'activehighlights');
};
export const DeleteHighlights: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deletehighlights(req), 'deleteHighlights');
};
