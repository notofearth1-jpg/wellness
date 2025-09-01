import { RequestHandler } from "express";
import { getDDList, logFrontEndError, searchAppContent } from "../services/generic.service";
import { callServiceMethod } from "./base.controller";

export const getDDListFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getDDList(req), "getDDListFn");
};

export const logFrontEndErrorFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, logFrontEndError(req), "logFrontEndErrorFn");
};

export const searchAppContentFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, searchAppContent(req), "searchAppContentFn");
};