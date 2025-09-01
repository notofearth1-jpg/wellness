import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  getAllServiceCategory,
  createServiceCategory,
  updateServiceCategory,
  deleteServiceCategory,
  getServiceCategoryById,
} from '../services/service-category';
import { getServiceSubCategoryById } from '../services/service-subcategory';

export const CreateServiceCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createServiceCategory(req), 'createServiceCategory');
};

export const GetAllServiceCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceCategory(req), 'getAllServiceCategory');
};

export const GetServiceCategoryById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceCategoryById(req), 'getServiceCategoryById');
};

export const UpdateServiceCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateServiceCategory(req), 'updateServiceCategory');
};

export const DeleteServiceCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteServiceCategory(req), 'deleteServiceCategory');
};

export const GetServiceSubCategoryById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceSubCategoryById(req), 'getServiceSubCategoryById');
};
