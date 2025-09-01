import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { closeAnInquiry, createInquiry, getAllInquiries, getInquiryById } from '../services/inquiry.service';


export const getAllInquiriesFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, getAllInquiries(req), 'getAllInquiriesFn');
  };
  
export const getInquiryByIdFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, getInquiryById(req), 'getInquiryByIdFn');
  };
  
export const saveInquiryFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, createInquiry(req), 'saveInquiryFn');
  };
    
export const closeAnInquiryFn: RequestHandler = (req, res) => {
    callServiceMethod(req, res, closeAnInquiry(req), 'closeAnInquiryFn');
  };
  