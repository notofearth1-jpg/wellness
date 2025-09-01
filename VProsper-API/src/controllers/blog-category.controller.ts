import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeBlogCategory,
  createBlogCategory,
  deleteBlogCategory,
  getAllBlogCategory,
  getBlogCategoryById,
  updateBlogCategory,
} from '../services/blog-category.service';

export const CreateBlogCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createBlogCategory(req), 'createBlogCategory');
};

export const GetAllBlogCategories: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllBlogCategory(req), 'getAllBlogCategory');
};

export const GetBlogCategoryById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getBlogCategoryById(req), 'getBlogCategoryById');
};

export const UpdateBlogCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateBlogCategory(req), 'updateBlogCategory');
};

export const DeleteBlogCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteBlogCategory(req), 'deleteBlogCategory');
};

export const ActiveBlogCategory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeBlogCategory(req), 'activeBlogCategory');
};
