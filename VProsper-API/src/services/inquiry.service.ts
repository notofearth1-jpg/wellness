import { DEBUG_MODE, DEBUG_MODE_RECIPIENT } from './../config/env.var';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Inquiry from '../model/inquiry.model';
import {
  createMessage,
  DEFAULT_STATUS_CODE_SUCCESS,
  duplicateMessage,
  failUpdatedMessage,
  FROM_DATE_GREATER,
  FROM_DATE_LESS,
  INQUIRY_ALREADY_EXIST,
  INQUIRY_CREATED,
  INTERNAL_SERVER_ERROR,
  notFoundMessage,
  RequireMessage,
  TO_DATE_LESS,
  updateMessage,
} from '../utils/app-messages';
import {
  clientEncryptData,
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import {
  sendInquiryEmailNotificationToSenderEmail,
  sendInquiryNotificationToAdminEmail,
} from './email-notification.service';

export const getAllInquiries = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    var { perPageRows, currentPage, orderBy, sortBy, search, fd, td, sh } = req.query;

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

    // Check if fromDate is provided and greater than today's date
    if (fd && new Date(fd) >= getLocalDate()) {
      return resError({
        message: FROM_DATE_LESS,
      });
    }

    // Check if toDate is provided and greater than today's date
    if (td && new Date(td) >= getLocalDate()) {
      return resError({
        message: TO_DATE_LESS,
      });
    }

    // Validate fromDate and toDate scenarios
    if (fd && td && fd > td) {
      return resError({
        message: FROM_DATE_GREATER,
      });
    }

    const inquiryWhere: WhereOptions = [
      fd
        ? {
            inquiry_date: { [Op.gte]: fd + 'T00:00:00' },
          }
        : {},
      td
        ? {
            inquiry_date: { [Op.lte]: td + 'T23:59:59' },
          }
        : {},
      search
        ? {
            [Op.or]: [
              { message_content: { [Op.iLike]: '%' + sanitizeSearchText(search) + '%' } },
              { inquiry_subject: { [Op.iLike]: '%' + sanitizeSearchText(search) + '%' } },
            ],
          }
        : {},
      sh === 'true'
        ? {}
        : {
            addressed_date: {
              [Op.eq]: null,
            },
          },
    ];

    const totalItems = await Inquiry.count({
      where: inquiryWhere,
    });

    data.totalItems = Number(totalItems);

    const findInquiries = await Inquiry.findAll({
      include: [
        {
          model: AppUser,
          as: 'AB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'first_name',
        'last_name',
        'message_content',
        'inquiry_subject',
        'inquiry_date',
        'contact_email_address',
        'contact_number',
        'addressed_date',
        [Sequelize.literal(`"AB->user_information"."full_name"`), 'addressed_by'],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: inquiryWhere,
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    const encryptRes = await clientEncryptData(
      JSON.stringify({
        pagination: data,
        item: findInquiries,
      }),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({
      data: encryptRes.data,
    });
  } catch (e) {
    throw e;
  }
};

export const getInquiryById = async (req: any) => {
  try {
    const inquiryId = req.params.id;

    if (!inquiryId) {
      return resError({
        message: RequireMessage('Inquiry Id'),
      });
    }

    const findInqiry = await Inquiry.findOne({
      include: [
        {
          model: AppUser,
          as: 'AB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'first_name',
        'last_name',
        'message_content',
        'inquiry_subject',
        'inquiry_date',
        'contact_email_address',
        'contact_number',
        'addressed_date',
        [Sequelize.literal(`"AB->user_information"."full_name"`), 'addressed_by'],
      ],
      where: {
        id: inquiryId,
      },
    });

    if (!findInqiry?.dataValues) {
      return resNotFound({
        message: notFoundMessage('Inquiry'),
      });
    }

    const encryptRes = await clientEncryptData(
      JSON.stringify(findInqiry),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({
      data: encryptRes.data,
    });
  } catch (e) {
    throw e;
  }
};

export const createInquiry = async (req: any) => {
  try {
    // const tokenRes = jwtTokenRes(req.headers.authorization);
    const payload_body = req.body;

    const inqObj = {
      first_name: payload_body.first_name,
      last_name: payload_body.last_name,
      contact_email_address: payload_body.contact_email_address,
      contact_number: payload_body.contact_number,
      message_content: payload_body.message_content,
      inquiry_subject: payload_body.inquiry_subject,
      inquiry_date: getLocalDate(),
    };

    const existingInquiry = await Inquiry.findOne({
      where: {
        contact_email_address: inqObj.contact_email_address,
        addressed_date: null,
      },
    });

    if (existingInquiry) {
      return resError({
        message: INQUIRY_ALREADY_EXIST,
      });
    }

    const createInq = await Inquiry.create(inqObj);

    const findAdminEmail = await AppUser.findOne({
      where: { role_id: 1 },
    });

    if (findAdminEmail?.dataValues.username)
      await sendInquiryNotificationToAdminEmail(
        {
          first_name: payload_body.first_name,
          last_name: payload_body.last_name ? payload_body.last_name : '',
          message_content: inqObj.message_content,
          inquiry_subject: inqObj.inquiry_subject,
        },
        findAdminEmail?.dataValues.username
      );

    return resSuccess({
      message: createMessage(INQUIRY_CREATED),
    });
  } catch (err) {
    throw err;
  }
};

export const closeAnInquiry = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const inquiryId = req.params.id;

    if (!inquiryId) {
      return resError({
        message: RequireMessage('Inquiry Id'),
      });
    }

    const existingInquiry = await Inquiry.findByPk(inquiryId);

    if (!existingInquiry) {
      return resError({
        message: notFoundMessage('Inquiry'),
      });
    }

    const inquiryObj = {
      addressed_date: getLocalDate(),
      addressed_by: tokenRes.id,
    };

    const [updateInq] = await Inquiry.update(inquiryObj, {
      where: {
        id: inquiryId,
      },
    });

    if (updateInq === 1) {
      const inquiryData = existingInquiry.dataValues;
      const updatedInquiry = await Inquiry.findByPk(inquiryId);
      await sendInquiryEmailNotificationToSenderEmail(
        {
          first_name: inquiryData.first_name,
          last_name: inquiryData.last_name ? inquiryData.last_name : '',
        },
        !DEBUG_MODE ? inquiryData.contact_email_address : DEBUG_MODE_RECIPIENT
      );
      return resSuccess({
        message: updateMessage('Inquiry'),
        data: updatedInquiry,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Inquiry'),
      });
    }
  } catch (err) {
    throw err;
  }
};
