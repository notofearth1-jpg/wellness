import { Request } from 'express';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { getLocalDate, resError, resSuccess } from '../utils/shared-functions';
import {
  TOPICS_MARK_AS_COMPLETED,
  createMessage,
  duplicateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import SessionCourseCompletedTopics from '../model/session-course-completed-topics.model';
import Session from '../model/session.model';
import { Op, Transaction } from 'sequelize';
import ServiceCourseContent from '../model/service-course-content.model';
import dbContext from '../config/dbContext';

export const createSessionCourseEntry = async (req: Request) => {
  let trn: Transaction | null = null;
  try {
    const { session_id, course_ids } = req.body;

    const findServiceID = await Session.findOne({
      where: {
        id: session_id,
      },
    });

    if (!findServiceID) {
      return resError({
        message: notFoundMessage('Session'),
      });
    }

    const uniqueCourseIds = [...new Set(course_ids)] as number[];

    const existingCourseContent = await ServiceCourseContent.findAll({
      where: {
        id: {
          [Op.in]: uniqueCourseIds,
        },
        deleted: '0',
        is_active: '1',
      },
    });

    if (existingCourseContent.length !== course_ids.length) {
      return resError({
        message: notFoundMessage('Course Content'),
      });
    }

    if (!(uniqueCourseIds && uniqueCourseIds.length > 0)) {
      return resSuccess();
    }

    trn = await dbContext.transaction();

    const promises = uniqueCourseIds.map(async (course_id: number) => {
      try {
        // Find or create the SessionCourseCompletedTopics record
        const [entry] = await SessionCourseCompletedTopics.findOrCreate({
          where: {
            session_id: session_id,
            course_id: course_id,
          },
          defaults: {
            session_id: session_id,
            service_id: findServiceID.dataValues.service_id,
            course_id: course_id,
            completion_date: getLocalDate(),
          },
          transaction: trn,
        });
        return entry;
      } catch (error) {
        throw error;
      }
    });

    const createdEntries = await Promise.all(promises);

    await trn.commit();

    return resSuccess({
      message: TOPICS_MARK_AS_COMPLETED,
      data: createdEntries,
    });
  } catch (error) {
    if (trn !== null) {
      await trn.rollback();
    }
    throw error;
  }
};
