import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeService,
  createService,
  deleteService,
  getAllRelatedService,
  getAllService,
  getAllServiceByCategory,
  getAllServiceById,
  getAllServiceBySubcategory,
  getCostSummaryForService,
  getServiceScheduleInfo,
  updateService,
} from '../services/services.service';
import { activeServiceCategory, getFaqsForService } from '../services/service-category';

export const CreateService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createService(req), 'createService');
};

export const GetAllService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllService(req), 'getAllService');
};

export const GetAllServiceById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceById(req), 'getAllServiceById');
};

export const GetAllServiceBySubcategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceBySubcategory(req), 'getAllServiceBySubcategory');
};

export const UpdateService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateService(req), 'updateService');
};

export const DeleteService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteService(req), 'deleteService');
};

export const ActiveServiceCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeServiceCategory(req), 'activeServiceCategory');
};

export const GetFaqsForService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getFaqsForService(req), 'getFaqsForService');
};

export const ActiveService: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeService(req), 'activeService');
};

export const getServiceScheduleInfoFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceScheduleInfo(req), 'getServiceScheduleInfoFn');
};

export const getCostSummaryForServiceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getCostSummaryForService(req), 'getCostSummaryForServiceFn');
};

export const getAllServiceByCategoryFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceByCategory(req), 'getAllServiceByCategoryFn');
};

export const getAllRelatedServiceFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllRelatedService(req), 'getAllRelatedServiceFn');
};
