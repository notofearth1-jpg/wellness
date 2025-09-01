import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeServiceCourseContent,
  createServiceCourseContent,
  deleteServiceCourseContent,
  getAllServiceCourseContent,
  getServiceCourseContentById,
  updateServiceCourseContent,
} from '../services/service-course-content.service';

export const CreateServiceCourseContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createServiceCourseContent(req), 'createServiceCourseContent');
};

export const GetAllServiceCourseContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllServiceCourseContent(req), 'getAllServiceCourseContent');
};

export const GetServiceCourseContentById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getServiceCourseContentById(req), 'getServiceCourseContentById');
};

export const UpdateServiceCourseContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateServiceCourseContent(req), 'updateServiceCourseContent');
};

export const DeleteServiceCourseContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteServiceCourseContent(req), 'deleteServiceCourseContent');
};

export const ActiveServiceCourseContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeServiceCourseContent(req), 'activeServiceCourseContent');
};
