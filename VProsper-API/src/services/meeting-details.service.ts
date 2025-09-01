import { Request } from 'express';
import { createMessage, updateMessage } from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';

import MeetingDetails from '../model/meeting-details.model';
import { calculateExpiry, getLocalDate, resSuccess } from '../utils/shared-functions';
import { MEETING_EXPIRY_DAYS } from '../config/env.var';

export const createMeetingDetails = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { meeting_link } = req.body;

    const existingMeeting = await MeetingDetails.findOne({
      where: {
        trainer_id: tokenRes.id,
      },
    });

    if (existingMeeting) {
      if (existingMeeting.meeting_link !== meeting_link) {
        await MeetingDetails.update(
          {
            meeting_link: meeting_link,
            created_date: getLocalDate(),
            expiry_date: calculateExpiry(getLocalDate(), Number(MEETING_EXPIRY_DAYS)),
          },
          {
            where: {
              trainer_id: tokenRes.id,
            },
          }
        );
      } else {
        return resSuccess({
          message: updateMessage('Meeting'),
        });
      }
    } else {
      await MeetingDetails.create({
        meeting_link: meeting_link,
        trainer_id: tokenRes.id,
        created_date: getLocalDate(),
        expiry_date: calculateExpiry(getLocalDate(), Number(MEETING_EXPIRY_DAYS)),
        is_current: '1',
      });
    }

    return resSuccess({
      message: existingMeeting ? updateMessage('Meeting') : createMessage('Meeting'),
    });
  } catch (error) {
    throw error;
  }
};

export const getMeetingDetails = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findMeetingDetails = await MeetingDetails.findOne({
      where: { trainer_id: tokenRes.id, is_current: '1' },
      attributes: ['meeting_link', 'created_date', 'expiry_date'],
    });

    return resSuccess({
      data: findMeetingDetails,
    });
  } catch (e) {
    throw e;
  }
};
