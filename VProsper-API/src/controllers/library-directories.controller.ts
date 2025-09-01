import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeLibraryDirectory,
  createLibraryDirectory,
  deleteLibraryDirectory,
  getAllLibraryDirectories,
  getLibraryDirectoryById,
  libraryDirectoryPaymentSummary,
  updateLibraryDirectory,
} from '../services/library-directories.service';

export const CreateLibraryDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createLibraryDirectory(req), 'createLibraryDirectory');
};

export const GetAllLibraryDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllLibraryDirectories(req), 'getAllLibraryDirectory');
};

export const GetLibraryDirectoryById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLibraryDirectoryById(req), 'getLibraryDirectoryById');
};

export const UpdateLibraryDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateLibraryDirectory(req), 'updateLibraryDirectory');
};
export const ActiveInActiveLibraryDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeLibraryDirectory(req), 'activeLibraryDirectory');
};
export const DeleteLibraryDirectory: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteLibraryDirectory(req), 'deleteLibraryDirectory');
};

export const libraryDirectoryPaymentSummaryFn: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    libraryDirectoryPaymentSummary(req),
    'libraryDirectoryPaymentSummaryFn'
  );
};
