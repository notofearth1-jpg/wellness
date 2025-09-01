import { clientEncryptData, sanitizeSearchText } from './../utils/shared-functions';
import { getLocalDate, resNotFound, resSuccess } from '../utils/shared-functions';
import { Includeable, Op, Sequelize, WhereOptions } from 'sequelize';
import { jwtTokenRes } from '../helpers/jwt.helper';
import {
  ADMIN_PREFIX,
  DEFAULT_STATUS_CODE_SUCCESS,
  TRAINER_PREFIX,
  USERS_PREFIX,
  activeInactiveMessage,
  notFoundMessage,
} from '../utils/app-messages';
import UserInformation, { UserInformationInstance } from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { USER_STATUS, USER_STATUS_LABEL, USER_TYPE_LABEL } from '../utils/app-constants';
import { ID_LENGTH, STATIC_ROLE } from '../utils/app-enumeration';

interface IAppUsersvalues extends Omit<UserInformationInstance, 'dataValues'> {
  user_role: number;
}
interface IAllUsers extends UserInformationInstance {
  dataValues: IAppUsersvalues & {
    app_user: {
      dataValues: {
        id: number;
        role_id: number;
      };
    };
  };
}

export const getAllUsers = async (req: any) => {
  try {
    let {
      perPageRows,
      currentPage,
      is_active,
      orderBy,
      sortBy,
      query,
      gender,
      user_role,
      user_id,
    } = req.query;

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    var data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const userIdSequelizeCol = Sequelize.literal(`
      CASE 
        WHEN "app_user"."role_id" = ${STATIC_ROLE.Customer}  
          THEN '${USERS_PREFIX}'
        WHEN "app_user"."role_id" = ${STATIC_ROLE.Trainer} 
          THEN '${TRAINER_PREFIX}'
        WHEN "app_user"."role_id" = ${STATIC_ROLE.SuperAdmin} 
          THEN '${ADMIN_PREFIX}'
      END
      || LPAD("app_user"."id"::text, ${ID_LENGTH.User}, '0')`);

    const userWhereClause: WhereOptions = [
      query ? { full_name: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } } : {},
      gender ? { gender_id: Number(gender) } : {},
      user_role
        ? Sequelize.where(Sequelize.col('"app_user"."role_id"'), Op.eq, Number(user_role))
        : {},
      user_id
        ? Sequelize.where(userIdSequelizeCol, Op.iLike, `%${sanitizeSearchText(user_id)}%`)
        : {},
    ];
    const userIncludeable: Includeable[] = [
      {
        model: AppUser,
        attributes: [
          'id',
          'username',
          [
            Sequelize.literal(`CASE user_status 
            WHEN 1 THEN '${USER_STATUS_LABEL[USER_STATUS.PendigVerification]}'
            WHEN 2 THEN '${USER_STATUS_LABEL[USER_STATUS.Verified]}'
            WHEN 3 THEN '${USER_STATUS_LABEL[USER_STATUS.ProfileCompleted]}'
            ELSE 'Unknown' END`),
            'user_status',
          ],
          [
            Sequelize.literal(`CASE role_id 
            WHEN 1 THEN '${USER_TYPE_LABEL[STATIC_ROLE.SuperAdmin]}'
            WHEN 2 THEN '${USER_TYPE_LABEL[STATIC_ROLE.Customer]}'
            WHEN 3 THEN '${USER_TYPE_LABEL[STATIC_ROLE.Trainer]}'
            ELSE 'Unknown' END`),
            'user_role',
          ],
          'last_login_date',
          'is_active',
          'role_id',
        ],
      },
    ];

    const totalItems = await UserInformation.count({
      where: userWhereClause,
      include: userIncludeable,
    });

    data.totalItems = Number(totalItems);

    const findUsers = await (<Promise<IAllUsers[]>>UserInformation.findAll({
      attributes: [
        'id',
        'app_user_id',
        'full_name',
        'email',
        'gender_id',
        [Sequelize.literal('"app_user"."last_login_date"'), 'last_login_date'],
        [userIdSequelizeCol, 'user_id'],
      ],
      include: userIncludeable,
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: userWhereClause,
    }));

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    const encryptRes = await clientEncryptData(
      JSON.stringify({ pagination: data, item: findUsers }),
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

export const activeInactiveUser = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const appUserToAI = await AppUser.findOne({
      where: { id: req.params.user_id, deleted: '0' },
    });

    if (!appUserToAI) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    await AppUser.update(
      {
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
        is_active: req.body.is_active,
      },
      {
        where: { id: appUserToAI.dataValues.id },
      }
    );
    return resSuccess({ message: activeInactiveMessage('User', req.body.is_active === '1') });
  } catch (error) {
    throw error;
  }
};
