import { Op, Order, Sequelize } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import SystemHelp from '../model/system_help.model';
import {
  STATIC_ROLE,
  SYSTEM_HELP_TARGET_AUDIENCE,
  ENTITY_TYPE_LABEL_FOR_MEDIA,
} from '../utils/app-enumeration';
import {
  activeInactiveMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failDeleteMessage,
  failUpdatedMessage,
  INTERNAL_SERVER_ERROR,
  notFoundMessage,
  RequireMessage,
  restoredMessage,
  updateMessage,
} from '../utils/app-messages';
import {
  getLocalDate,
  resError,
  resNotFound,
  resSuccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import HelpCategory from '../model/help-category';
import AppUser from '../model/app-user.model';
import UserInformation from '../model/user-information.model';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';

export const createSystemHelp = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const {
      topic,
      help_category_id,
      display_sequence,
      tags,
      help_description,
      reference_links,
      help_video_url,
      target_audiance,
    } = req.body;

    const existingSystemHelp = await SystemHelp.findOne({
      where: {
        topic: topic,
        deleted: '0',
      },
    });

    if (existingSystemHelp) {
      return resError({
        message: duplicateMessage('System Help'),
      });
    }

    const createSystemhelp = await SystemHelp.create({
      topic: topic,
      help_category_id: help_category_id,
      display_sequence: display_sequence,
      tags: tags || null,
      help_description: help_description,
      reference_links: reference_links || null,
      help_video_url: help_video_url || null,
      target_audiance: target_audiance || null,
      created_date: getLocalDate(),
      created_by: tokenRes.id,
    });

    if (help_video_url) {
      const newCoverImageUrl = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.SystemHelp,
        createSystemhelp.dataValues.id,
        help_video_url
      );

      await SystemHelp.update(
        {
          help_video_url: newCoverImageUrl,
        },
        {
          where: {
            id: createSystemhelp.dataValues.id,
          },
        }
      );
    }

    return resSuccess({
      message: createMessage('System Help'),
      data: createSystemhelp,
    });
  } catch (error) {
    throw error;
  }
};

export const updateSystemHelp = async (req: any) => {
  try {
    const systemHelpId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const {
      topic,
      help_category_id,
      display_sequence,
      tags,
      help_description,
      reference_links,
      help_video_url,
      target_audiance,
    } = req.body;

    if (!systemHelpId) {
      return resError({
        message: RequireMessage('System Help Id'),
      });
    }

    const existingSystemHelp = await SystemHelp.findByPk(systemHelpId);

    if (!existingSystemHelp) {
      return resError({
        message: notFoundMessage('System Help'),
      });
    }

    const [update] = await SystemHelp.update(
      {
        topic: topic,
        help_category_id: help_category_id,
        display_sequence: display_sequence,
        tags: tags || [],
        help_description: help_description,
        reference_links: reference_links || null,
        help_video_url: help_video_url || null,
        target_audiance: target_audiance || null,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: systemHelpId,
        },
      }
    );

    if (update === 1) {
      const updatedSystemHelp = await SystemHelp.findByPk(systemHelpId);
      return resSuccess({
        message: updateMessage('System Help'),
        data: updatedSystemHelp,
      });
    } else {
      return resError({
        message: failUpdatedMessage('System Help'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteSystemHelp = async (req: any) => {
  try {
    const sysHelpId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!sysHelpId) {
      return resError({
        message: RequireMessage('Service Category Id'),
      });
    }

    const existingHelp = await SystemHelp.findByPk(sysHelpId);

    if (!existingHelp) {
      return resError({
        message: notFoundMessage('System Help'),
      });
    }

    const update = await SystemHelp.update(
      {
        deleted: existingHelp.deleted === '1' ? '0' : '1',
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: sysHelpId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message:
          existingHelp.deleted === '1'
            ? restoredMessage(`System Help [${existingHelp.topic}]`)
            : deleteMessage('System Help'),
      });
    } else {
      return resError({
        message: failDeleteMessage('Service Category'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeSystemHelp = async (req: any) => {
  try {
    const sysHelpId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!sysHelpId) {
      return resError({
        message: RequireMessage('System Help Id'),
      });
    }

    const existingSystemHelp = await SystemHelp.findByPk(sysHelpId);

    if (!existingSystemHelp) {
      return resError({
        message: notFoundMessage('System Help'),
      });
    }

    const update = await SystemHelp.update(
      {
        is_active: req.body.is_active,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: sysHelpId,
        },
      }
    );

    if (update[0] === 1) {
      return resSuccess({
        message: activeInactiveMessage('System Help', req.body.is_active === '1'),
      });
    } else {
      return resError({
        message: failUpdatedMessage('System Help'),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const getAllSystemHelp = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const categoryId = req.params.categoryId;

    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { query, sd } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'display_sequence',
    };

    const wherequery = [
      query
        ? {
            [Op.or]: [
              { topic: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              { help_description: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
            ],
          }
        : {},
      tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
        ? {}
        : {
            deleted: {
              [Op.eq]: '0',
            },
          },
      {
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
      tokenRes?.role_id !== STATIC_ROLE.SuperAdmin
        ? {
            target_audiance: {
              [Op.in]: [
                SYSTEM_HELP_TARGET_AUDIENCE.All,
                ...(tokenRes.role_id === STATIC_ROLE.Trainer
                  ? [SYSTEM_HELP_TARGET_AUDIENCE.Trainer]
                  : []),
                ...(tokenRes.role_id === STATIC_ROLE.Customer
                  ? [SYSTEM_HELP_TARGET_AUDIENCE.User]
                  : []),
              ],
            },
          }
        : {},
      categoryId
        ? {
            help_category_id: {
              [Op.eq]: categoryId,
            },
          }
        : {},
    ];

    const totalItems = await (<any>SystemHelp.count(<any>{
      where: wherequery,
    }));

    data.totalItems = Number(totalItems);

    let order: Order = [];
    if (tokenRes.role_id === STATIC_ROLE.SuperAdmin) {
      order = [[Sequelize.literal(data.sortBy), data.orderBy]];
    } else {
      order = [
        ['display_sequence', 'ASC'],
        ['topic', 'ASC'],
      ];
    }

    const findSystemHelp = await SystemHelp.findAll({
      include: [
        {
          model: HelpCategory,
          where: {
            deleted: {
              [Op.eq]: '0',
            },
            ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
          },
          attributes: ['id', 'category_title', 'display_sequence'],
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
          as: 'MB',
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
        'topic',
        'display_sequence',
        'help_category_id',
        'tags',
        'help_description',
        'reference_links',
        'target_audiance',
        'help_video_url',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: order,
      where: wherequery,
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: findSystemHelp },
    });
  } catch (e) {
    throw e;
  }
};

export const getSystemHelpById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const systemHelpID = req.params.id;

    const findSystemHelp: any = await SystemHelp.findOne({
      attributes: [
        'topic',
        'display_sequence',
        'tags',
        'help_description',
        'reference_links',
        'help_video_url',
        'target_audiance',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        'created_by',
        'modified_by',
      ],
      include: {
        model: HelpCategory,
        where: {
          deleted: {
            [Op.eq]: '0',
          },
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
      },
      where: {
        id: {
          [Op.eq]: systemHelpID,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findSystemHelp) {
      return resNotFound({ message: notFoundMessage('System Help ') });
    }

    return resSuccess({
      data: findSystemHelp,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};
