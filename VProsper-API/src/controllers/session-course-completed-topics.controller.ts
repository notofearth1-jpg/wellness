import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createSessionCourseEntry } from '../services/session-course-completed-topics.service';

export const createSessionCourseEntryFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createSessionCourseEntry(req), 'createSessionCourseEntryFn');
};
