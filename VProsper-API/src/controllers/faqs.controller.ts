import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeFaqs,
  createFaqs,
  deleteFaqs,
  getAllFaqs,
  getFaqsById,
  updateFaqs,
} from '../services/faqs.service';

export const CreateFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createFaqs(req), 'createFaqs');
};

export const GetAllFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllFaqs(req), 'getAllFaqs');
};

export const getGeneralFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllFaqs(req, true), 'getGeneralFaqs');
};

export const GetFaqsById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getFaqsById(req), 'getFaqsById');
};

export const UpdateFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateFaqs(req), 'updateFaqs');
};

export const DeleteFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteFaqs(req), 'deleteFaqs');
};

export const ActiveFaqs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeFaqs(req), 'activeFaqs');
};
