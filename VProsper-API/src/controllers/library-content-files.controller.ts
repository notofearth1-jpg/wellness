import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createLibraryContentFiles,
  getAllLibraryContentFiles,
  getLibraryContentByLibraryContentId,
  getLibraryContentFilesById,
  updateLibraryContentFiles,
} from '../services/library-content-files.service';

export const CreateLibraryContentFiles: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createLibraryContentFiles(req), 'createLibraryContentFiles');
};

export const GetAllLibraryContentFiles: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllLibraryContentFiles(req), 'getAllLibraryContentFiles');
};

export const GetLibraryContentFilesById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLibraryContentFilesById(req), 'getLibraryContentFilesById');
};

export const UpdateLibraryContentFiles: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateLibraryContentFiles(req), 'updateLibraryContentFiles');
};
export const GetLibraryContentByLibraryContentId: RequestHandler = (req, res) => {
  callServiceMethod(
    req,
    res,
    getLibraryContentByLibraryContentId(req),
    'getLibraryContentByLibraryContentId'
  );
};
