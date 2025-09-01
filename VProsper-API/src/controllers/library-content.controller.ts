import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeLibraryContent,
  createLibraryContent,
  deleteLibraryContent,
  getAllLibraryContent,
  getLibDirectoryHierarchy,
  getLibraryContentByDirectory,
  getLibraryContentById,
  libraryContentPaymentSummary,
  searchLibraryContent,
  updateLibraryContent,
} from '../services/library-content.service';

export const CreateLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createLibraryContent(req), 'createLibraryContent');
};

export const GetAllLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllLibraryContent(req), 'getAllLibraryContent');
};

export const GetLibraryContentById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLibraryContentById(req), 'getLibraryContentById');
};

export const UpdateLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateLibraryContent(req), 'updateLibraryContent');
};
export const ActiveInActiveLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeLibraryContent(req), 'activeLibraryContent');
};
export const DeleteLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteLibraryContent(req), 'deleteLibraryContent');
};
export const SearchLibraryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, searchLibraryContent(req), 'searchLibraryContent');
};
export const GetLibraryContentByDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLibraryContentByDirectory(req), 'getLibraryContentByDirectory');
};

export const getLibDirectoryHierarchyFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLibDirectoryHierarchy(req), 'getLibDirectoryHierarchyFn');
};

export const libraryContentPaymentSummaryFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, libraryContentPaymentSummary(req), 'libraryContentPaymentSummaryFn');
};
