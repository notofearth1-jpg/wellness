import { RequestHandler } from "express";
import modelValidator from "../model.validator";
import { getDDListValidationRule } from "./generic.rules";

export const getDDListValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, getDDListValidationRule);
};
