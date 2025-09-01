import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  createAddress,
  getAllAddress,
  getAllAddressById,
  getDefaultAddress,
  updateUserAddress,
} from '../services/address.service';

export const createAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createAddress(req), 'createAddressFn');
};

export const getAllAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllAddress(req), 'getAllAddressFn');
};

export const getAllAddressByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllAddressById(req), 'getAllAddressByIdFn');
};

export const updateUserAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, updateUserAddress(req), 'updateUserAddressFn');
};

export const getDefaultAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getDefaultAddress(req), 'getDefaultAddressFn');
};
