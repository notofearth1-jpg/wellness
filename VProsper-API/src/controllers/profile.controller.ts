import { RequestHandler } from 'express';
import {
  changeDefaultAddress,
  deleteAddress,
  deleteUser,
  getGeocode,
  getLocation,
  getProfileMenuItems,
  getTrainerById,
  getTrainerInformation,
  getUserInformation,
  saveTrainerInformation,
  saveUserInformation,
  sendAlternateOTP,
} from '../services/profile.service';
import { callServiceMethod } from './base.controller';

export const saveUserInformationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, saveUserInformation(req), 'saveUserInformationFn');
};

export const getUserInformationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getUserInformation(req), 'getUserInformationFn');
};

export const changeDefaultAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, changeDefaultAddress(req), 'changeDefaultAddressFn');
};

export const deleteAddressFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteAddress(req), 'deleteAddressFn');
};

export const SaveTrainerInformationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, saveTrainerInformation(req), 'saveTrainerInformation');
};

export const GetTrainerInformationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getTrainerInformation(req), 'getTrainerInformationFn');
};

export const getTrainerByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getTrainerById(req), 'getTrainerByIdFn');
};

export const getProfileMenuItemsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getProfileMenuItems(req), 'getProfileMenuItemsFn');
};

export const deleteUserFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, deleteUser(req), 'deleteUserFn');
};

export const getGeocodeFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getGeocode(req), 'getGeocodeFn');
};

export const getLocationFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getLocation(req), 'getLocationFn');
};

export const sendAlternateOTPFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, sendAlternateOTP(req), 'sendAlternateOTPFn');
};
