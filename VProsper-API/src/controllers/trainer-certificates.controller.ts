import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createTrainerCertificate,
  deleteTrainerCertificates,
  getAllTrainerCertificates,
  getTrainerCertificateById,
  updateTrainerCertificate,
} from '../services/trainer-certificates.service';

export const CreateTrainerCertificate: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createTrainerCertificate(req), 'createTrainerCertificate');
};

export const GetAllTrainerCertificates: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTrainerCertificates(req), 'getAllTrainerCertificates');
};

export const GetTrainerCertificateById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getTrainerCertificateById(req), 'getTrainerCertificateById');
};

export const UpdateTrainerCertificate: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateTrainerCertificate(req), 'updateTrainerCertificate');
};

export const DeleteTrainerCertificates: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteTrainerCertificates(req), 'deleteTrainerCertificates');
};

export const getAllTc: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTrainerCertificates(req, true), 'getAllTc');
};
