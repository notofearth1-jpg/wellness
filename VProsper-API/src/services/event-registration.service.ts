import { DEBUG_MODE, DEBUG_MODE_RECIPIENT } from './../config/env.var';
import { Request } from 'express';
import {
  getLocalDate,
  resError,
  resSuccess,
  resUnauthorizedAccess,
  resBadRequest,
  dateFormat,
  convertToReadableTime,
} from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  EVENT_REGISTRATION_EMAIL_PHONE_REQUIRED,
  createMessage,
  duplicateMessage,
} from '../utils/app-messages';

import { jwtTokenRes } from '../helpers/jwt.helper';
import Events from '../model/events.model';
import { STATIC_ROLE } from '../utils/app-enumeration';
import EventRegistration from '../model/events-registration.model';
import { eventSubscriptionEmail } from './email-notification.service';

export const createEventRegistration = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { event_id, first_name, last_name, participant_age, email_address, mobile_number } =
      req.body;

    if (!email_address && !mobile_number)
      return resBadRequest({ message: EVENT_REGISTRATION_EMAIL_PHONE_REQUIRED });

    const eventRegistration = await EventRegistration.findOne({
      where: [
        {
          event_id: event_id,
          app_user_id: tokenRes.id,
        },
        email_address ? { email_address: email_address } : {},
        mobile_number ? { mobile_number: mobile_number } : {},
      ],
    });

    if (eventRegistration) {
      return resError({
        message: duplicateMessage('Event Registraion'),
      });
    }

    const createEventRegistration = await EventRegistration.create({
      event_id: event_id,
      registration_date: getLocalDate(),
      first_name: first_name,
      last_name: last_name,
      participant_age: participant_age,
      email_address: email_address,
      mobile_number: mobile_number,
      app_user_id: tokenRes.id,
    });

    if (email_address) {
      const findEvent = await Events.findOne({
        where: {
          id: event_id,
        },
      });
      const data = findEvent?.dataValues;
      await eventSubscriptionEmail(
        {
          username: first_name + last_name,
          event_name: data?.title ? data.title : '',
          total_amount: 0,
          venue: data?.venue,
          schedule_start_date: dateFormat(data?.event_start_date),
          schedule_end_date: dateFormat(data?.event_end_date),
          schedule_start_time: convertToReadableTime(data?.event_start_time),
          schedule_end_time: convertToReadableTime(data?.event_end_time),
        },
        !DEBUG_MODE ? email_address : DEBUG_MODE_RECIPIENT
      );
    }

    return resSuccess({
      message: createMessage('Event Registraion'),
      data: { ...createEventRegistration.dataValues },
    });
  } catch (error) {
    throw error;
  }
};

export const getAllEventRegistrations = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) return resUnauthorizedAccess();

    const pEventId = req.params.id;

    if (!pEventId) return resBadRequest();

    let { perPageRows, currentPage, orderBy, sortBy } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const totalItems = await (<any>EventRegistration.count(<any>{
      where: { event_id: pEventId },
    }));

    data.totalItems = Number(totalItems);

    const eventRegistrations = await EventRegistration.findAll({
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: { event_id: pEventId },
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: eventRegistrations },
    });
  } catch (e) {
    throw e;
  }
};
