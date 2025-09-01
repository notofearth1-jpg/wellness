import {
  getLocalDate,
  resError,
  resSuccess,
  resUnauthorizedAccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import {
  RequireMessage,
  createMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import Grievances from '../model/grievances.model';
import GrievanceConversation from '../model/grievance-conversation.model';
import { GRIEVANCE_STATUS, STATIC_ROLE } from '../utils/app-enumeration';

export const getAllGrievances = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    var { perPageRows, currentPage, orderBy, sortBy, query } = req.query;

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

    const grievanceWhere: WhereOptions = [
      tokenRes.role_id !== STATIC_ROLE.SuperAdmin
        ? {
            complainer_id: tokenRes.id,
          }
        : {},
      query ? { complaint_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } } : {},
    ];

    const totalItems = await (<any>Grievances.count({
      where: grievanceWhere,
    }));

    data.totalItems = Number(totalItems);

    const findGrevances = await Grievances.findAll({
      include: [
        {
          model: AppUser,
          as: 'MB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'CB',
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
        'complaint_date',
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'complainer'],
        'complaint_title',
        'complaint_detail',
        ['grievance_status', 'grievance_status_id'],
        'grievance_status',
        'modified_date',
        'booking_id',
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
        [
          Sequelize.literal(
            `(select count(*) from grievance_conversation AS GC where GC.grievance_id = "grievances"."id" AND modified_by != ${tokenRes.id}  AND is_seen = '0')::integer`
          ),
          'unread_messages',
        ],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: grievanceWhere,
    });

    const FindGrievancess = findGrevances.map((gri: any) => ({
      ...gri.toJSON(),
      grievance_status: GRIEVANCE_STATUS[gri.grievance_status], // Map enum value to its textual representation
    }));

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    return resSuccess({
      data: { pagination: data, item: FindGrievancess },
    });
  } catch (e) {
    throw e;
  }
};

export const getGrievanceById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const grievanceId = req.params.id;

    if (!grievanceId) {
      return resError({
        message: RequireMessage('Grievance Id'),
      });
    }

    const findGrievances = await Grievances.findOne({
      order: [[Sequelize.col('"grievance_conversations"."log_date"'), 'ASC']],
      include: [
        {
          model: AppUser,
          as: 'MB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'CB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'AT',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: GrievanceConversation,
          include: [
            {
              model: AppUser,
              as: 'AT',
              attributes: [],
              include: [
                {
                  model: UserInformation,
                  attributes: [],
                },
              ],
            },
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
            {
              model: AppUser,
              as: 'GCMB',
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
            'comment',
            'pass_on_reason',
            'log_date',
            'assign_date',
            'modified_by',
            'file_path',
            [
              Sequelize.literal(`"grievance_conversations->AB->user_information"."full_name"`),
              'assigned_by',
            ],
            [
              Sequelize.literal(`"grievance_conversations->AT->user_information"."full_name"`),
              'assigned_to',
            ],
            [
              Sequelize.literal(`"grievance_conversations->GCMB->user_information"."full_name"`),
              'modified_by_name',
            ],
            [Sequelize.literal(`"grievance_conversations->GCMB"."role_id"`), 'role_id'],
            'modified_date',
          ],
        },
      ],
      attributes: [
        'id',
        'complaint_date',
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'complainer'],
        'complainer_id',
        [Sequelize.literal(`"AT->user_information"."full_name"`), 'against_trainer'],
        'against_trainer_id',
        'complaint_title',
        'complaint_detail',
        'booking_id',
        [
          Sequelize.literal(
            `(select booking_number from bookings b where b.id = "grievances"."booking_id" limit 1)`
          ),
          'booking_number',
        ],
        [
          Sequelize.literal(
            `(select s.service_title from bookings b inner join services s on s.id = b.service_id where b.id = "grievances"."booking_id" limit 1)`
          ),
          'service_title',
        ],
        'grievance_status',
        'modified_date',
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
        [
          Sequelize.literal(
            `(select count(*) from grievance_conversation AS GC where GC.grievance_id = "grievances"."id" AND modified_by != ${tokenRes.id} AND is_seen = '0')::integer`
          ),
          'unread_messages',
        ],
      ],
      where: {
        id: grievanceId,
      },
    });

    return resSuccess({
      data: findGrievances,
    });
  } catch (e) {
    throw e;
  }
};

export const createGrievance = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const payload_body = req.body;

    const griObj = {
      complainer_id: tokenRes.id,
      complaint_date: getLocalDate(),
      complaint_title: payload_body.complaint_title,
      complaint_detail: payload_body.complaint_detail,
      against_trainer_id: payload_body.against_trainer_id || null,
      booking_id: payload_body.booking_id || null,
      grievance_status: GRIEVANCE_STATUS.Pending,
      modified_date: payload_body.modified_date || null,
      modified_by: payload_body.modified_by || null,
    };

    const createGriv = await Grievances.create(griObj);

    return resSuccess({
      message: createMessage('Grievance'),
      data: { ...createGriv.dataValues },
    });
  } catch (err) {
    throw err;
  }
};

export const updateGrievance = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const grievanceUpdateId = req.params.id;

    if (!grievanceUpdateId) {
      return resError({
        message: RequireMessage('Grievance Id'),
      });
    }

    const existingGriv = await Grievances.findByPk(grievanceUpdateId);

    if (!existingGriv) {
      return resError({
        message: notFoundMessage('Grievance'),
      });
    }
    const payload_body = req.body;

    const griObj = {
      complaint_title: payload_body.complaint_title,
      complaint_detail: payload_body.complaint_detail,
      against_trainer_id: payload_body.against_trainer_id,
      booking_id: payload_body.booking_id,
      grievance_status: payload_body.grievance_status,
      modified_date: getLocalDate(),
      modified_by: tokenRes.id,
    };

    const [updateGriv] = await Grievances.update(griObj, {
      where: {
        id: grievanceUpdateId,
      },
    });

    if (updateGriv === 1) {
      const updatedGrivacne = await Grievances.findByPk(grievanceUpdateId);
      return resSuccess({
        message: updateMessage('Grievance'),
        data: updatedGrivacne,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Grievance'),
      });
    }
  } catch (err) {
    throw err;
  }
};

export const createGrievanceConversation = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { grievance_id, comment, grievance_conversation_id, file_path } = req.body;

    if (!grievance_id) {
      return resError({
        message: RequireMessage('Grievance Id'),
      });
    }

    const griCovObj = {
      grievance_id: grievance_id,
      log_date: getLocalDate(),
      comment: comment,
      grievance_conversation_id: grievance_conversation_id || null,
      modified_by: tokenRes.id,
      is_seen: '0',
      file_path: file_path || null,
    };
    const createGriv = await GrievanceConversation.create(griCovObj);
    return resSuccess({
      message: createMessage('Grievance Conversation'),
      data: { ...createGriv.dataValues },
    });
  } catch (err) {
    throw err;
  }
};

export const updateGrievanceConversation = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const grievanceConversationUpdateId = req.params.id;

    if (!grievanceConversationUpdateId) {
      return resError({
        message: RequireMessage('Grievance Conversation Id'),
      });
    }

    const existingGrivConv = await GrievanceConversation.findByPk(grievanceConversationUpdateId);

    if (!existingGrivConv) {
      return resError({
        message: notFoundMessage('Grievance Conversation'),
      });
    }

    if (existingGrivConv.modified_by !== tokenRes.id) {
      return resUnauthorizedAccess();
    }

    const griConvObj = {
      grievance_id: req.body.grievance_id,
      modified_date: getLocalDate(),
      comment: req.body.comment,
      assigned_by: req.body.assigned_by || existingGrivConv.assigned_by,
      assigned_to: req.body.assigned_to || existingGrivConv.assigned_to,
      assign_date: getLocalDate(),
      pass_on_reason: req.body.pass_on_reason || existingGrivConv.pass_on_reason,
      file_path: req.body.file_path,
      grievance_conversation_id:
        req.body.grievance_conversation_id || existingGrivConv.grievance_conversation_id,
    };

    const [updateGriv] = await GrievanceConversation.update(griConvObj, {
      where: {
        id: grievanceConversationUpdateId,
      },
    });

    if (updateGriv === 1) {
      const updatedGrievanceConvesation = await GrievanceConversation.findByPk(
        grievanceConversationUpdateId
      );
      return resSuccess({
        message: updateMessage('Grievance Conversation'),
        data: updatedGrievanceConvesation,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Grievance Conversation'),
      });
    }
  } catch (err) {
    throw err;
  }
};

export const markReadGrievanceConversation = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const grievanceUpdateId = req.params.id;

    if (!grievanceUpdateId) {
      return resError({
        message: RequireMessage('Grievance Id'),
      });
    }

    const existingGriv = await Grievances.findOne({
      where: {
        id: grievanceUpdateId,
        ...(tokenRes.id !== STATIC_ROLE.SuperAdmin
          ? {
              complainer_id: tokenRes.id,
            }
          : {}),
      },
    });

    if (!existingGriv) {
      return resError({
        message: notFoundMessage('Grievance'),
      });
    }

    await GrievanceConversation.update(
      { is_seen: '1' },
      {
        where: {
          modified_by: { [Op.ne]: tokenRes.id },
          grievance_id: grievanceUpdateId,
          is_seen: '0',
        },
      }
    );

    return resSuccess();
  } catch (err) {
    throw err;
  }
};
