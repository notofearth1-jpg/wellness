import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import {
  generateTrainerPayout,
  getAllPaymentDue,
  getAllTransaction,
  getPaymentDueSummary,
  getPayoutHistory,
  getPayoutHistoryDetails,
  getTransactionById,
} from '../services/payment-transaction.service';

export const getAllTransactionFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllTransaction(req), 'getAllTransactionFn');
};

export const getTransactionByIdFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getTransactionById(req), 'getTransactionByIdFn');
};

export const getAllPaymentDueFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getAllPaymentDue(req), 'getAllPaymentDue');
};

export const getPaymentDueSummaryFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getPaymentDueSummary(req), 'getPaymentDueSummaryFn');
};

export const generateTrainerPayoutFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, generateTrainerPayout(req), 'generateTrainerPayoutFn');
};

export const getPayoutHistoryFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getPayoutHistory(req), 'getPayoutHistoryFn');
};

export const getPayoutHistoryDetailsFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getPayoutHistoryDetails(req), 'getPayoutHistoryDetailsFn');
};
