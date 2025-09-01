import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createBlog,
  createBlogReview,
  deleteBlog,
  getAllBlogs,
  getBlogById,
  updateBlog,
} from '../services/blogs.service';

export const CreateBlog: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createBlog(req), 'createBlog');
};

export const GetAllBlogs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllBlogs(req), 'getAllBlogs');
};

export const GetBlogById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getBlogById(req), 'getBlogById');
};

export const UpdateBlog: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateBlog(req), 'updateBlog');
};

export const DeleteBlog: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteBlog(req), 'deleteBlog');
};

export const GetFeed: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllBlogs(req, true), 'GetFeed');
};

export const createBlogReviewFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createBlogReview(req), 'CreateBlogReview');
};

export const GetMyBlogs: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllBlogs(req, false, true), 'GetMyBlogs');
};