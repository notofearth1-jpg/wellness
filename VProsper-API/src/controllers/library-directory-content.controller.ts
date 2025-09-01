import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createLibraryDirectoryContent,
  getAllLibraryDirectoryContent,
  getLibraryDirectoryContentById,
  getLibraryDirectoryContentByLibraryDirectoryId,
  updateLibraryDirectoryContent,
} from '../services/library-directory-content.service';

export const CreateLibraryDirectoryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createLibraryDirectoryContent(req), 'createLibraryDirectoryContent');
};

export const GetAllLibraryDirectoryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllLibraryDirectoryContent(req), 'getAllLibraryDirectoryContent');
};

export const GetLibraryDirectoryContentById: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getLibraryDirectoryContentById(req),
    'getLibraryDirectoryContentById'
  );
};

export const UpdateLibraryDirectoryContent: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateLibraryDirectoryContent(req), 'updateLibraryDirectoryContent');
};
export const GetLibraryDirectoryContentByLibraryDirectoryId: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getLibraryDirectoryContentByLibraryDirectoryId(req),
    'getLibraryDirectoryContentByLibraryDirectoryId'
  );
};
