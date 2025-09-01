import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  activeSubscriptionPackage,
  createSubscriptionPackages,
  deleteSubscriptionPackage,
  getAllSubscriptionPackage,
  getSubscriptionPackageById,
  updateSubscriptionPackage,
} from '../services/subscription-packages.service';

export const CreateSubscriptionPackage: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createSubscriptionPackages(req), 'createSubscriptionPackages');
};

export const GetAllSubscriptionPackages: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllSubscriptionPackage(req), 'getAllSubscriptionPackage');
};

export const GetSubscriptionPackageById: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getSubscriptionPackageById(req), 'getSubscriptionPackageById');
};

export const UpdateSubscriptionPackage: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateSubscriptionPackage(req), 'updateSubscriptionPackage');
};

export const DeleteSubscriptionPackage: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteSubscriptionPackage(req), 'deleteSubscriptionPackage');
};

export const ActiveSubscriptionPackage: RequestHandler = (req, res) => {
  callServiceMethod(req, res, activeSubscriptionPackage(req), 'activeSubscriptionPackage');
};
