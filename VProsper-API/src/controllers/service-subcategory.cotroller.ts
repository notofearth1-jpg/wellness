import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeServiceSubCategory,
  createServiceSubcategory,
  deleteServiceSubcategory,
  getAllServiceSubcategory,
  getServiceSubcategoryById,
  updateServiceSubcategory,
} from '../services/service-subcategory';

export const CreateServiceSubcategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createServiceSubcategory(req), 'createServiceSubcategory');
};

export const GetAllServiceSubcategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceSubcategory(req), 'getAllServiceSubcategory');
};

export const GetServiceSubcategoryById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceSubcategoryById(req), 'getServiceSubcategoryById');
};

export const UpdateServiceSubcategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateServiceSubcategory(req), 'updateServiceSubcategory');
};

export const DeleteServiceSubcategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteServiceSubcategory(req), 'deleteServiceSubcategory');
};

export const ActiveServiceSubCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeServiceSubCategory(req), 'activeServiceSubCategory');
};
