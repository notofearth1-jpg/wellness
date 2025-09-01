import { Router } from "express";
import { authentication, authorization, } from "../middlewares/authenticate";
import { closeAnInquiryFn, getAllInquiriesFn, getInquiryByIdFn } from "../controllers/inquiry.controller";


export default (app: Router) => {
  app.get("/inquiry", [authentication,authorization],getAllInquiriesFn);
  app.get("/inquiry/:id", [authentication, authorization],getInquiryByIdFn);
  app.put('/inquiry/:id', [authentication, authorization],closeAnInquiryFn);
};
