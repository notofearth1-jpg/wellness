import { Request } from 'express';
import { calculateAge, getLocalDate, resNotFound, resSuccess } from '../utils/shared-functions';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { notFoundMessage, SEARCHHISTORY_CREATED_SUCCESSFULLY } from '../utils/app-messages';
import SearchHistory from '../model/search-history.model';
import dbContext from '../config/dbContext';
import { QueryTypes, Sequelize } from 'sequelize';
import { AGE_RESULT_TYPE, SEARCH_CATEGORY, STATIC_ROLE } from '../utils/app-enumeration';
import UserInformation from '../model/user-information.model';

export const createSearchHistory = async (req: Request) => {
  try {
    const { search_text, search_category, entity_record_id, entity_type } = req.body;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const createHighlight = await SearchHistory.create({
      search_text: search_text,
      search_date: getLocalDate(),
      user_id: tokenRes.id,
      search_category: search_category,
      entity_record_id: entity_record_id,
    });

    return resSuccess({
      message: SEARCHHISTORY_CREATED_SUCCESSFULLY,
      data: createHighlight,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllSearchHistory = async (req: any) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  let userGender = 0;
  let userAge = 0;
  const userInformation = await UserInformation.findOne({
    where: { app_user_id: tokenRes.id, deleted: '0' },
  });
  if (!(userInformation && userInformation.dataValues)) {
    return resNotFound({ message: notFoundMessage('User information') });
  }
  if (userInformation.dataValues.gender_id) {
    userGender = userInformation.dataValues.gender_id;
  }

  if (userInformation.dataValues.dob) {
    const dobParts = userInformation.dataValues.dob.split('/').map(Number);
    userAge = calculateAge(
      new Date(dobParts[2], dobParts[1] - 1, dobParts[0]),
      AGE_RESULT_TYPE.Years
    );
  }

  try {
    const findSearchHistory = await dbContext.query(
      `
      SELECT *
      FROM (
        SELECT "search_text"
          ,"search_category"
          ,"entity_record_id"
          ,"search_date"
          ,ROW_NUMBER() OVER (
            PARTITION BY search_category
            ,entity_record_id ORDER BY search_date DESC
            ) AS "rn"
        FROM "search_history" AS "search_history"
        WHERE (
            "search_history"."user_id" = ${tokenRes.id}
            AND CASE 
              WHEN search_category = 1
                THEN EXISTS (
                    SELECT 1
                    FROM services
                    WHERE id = "search_history"."entity_record_id"
                      AND deleted = '0'
                      AND is_active = '1'
                      AND is_published = '1'
                      AND publish_date < NOW()
                      AND (${tokenRes.role_id} = ${STATIC_ROLE.SuperAdmin} OR 
                          (${userAge} BETWEEN coalesce(service_age_min_criteria,0) AND coalesce(service_age_max_criteria,100)
                          AND (
                            coalesce(service_for_gender,'B') = 'B'
                            OR 
                            coalesce(service_for_gender,'B') = CASE WHEN ${userGender} = 1 then 'M' WHEN ${userGender} = 2 then 'F' else coalesce(service_for_gender,'B') END
                            ))	
                          )
                    )
              WHEN search_category = 2
                THEN EXISTS (
                    SELECT 1
                    FROM blogs
                    WHERE id = "search_history"."entity_record_id"
                      AND published = '1'
                      AND publish_date < NOW()
                      AND (
                        expiry_date >= CURRENT_DATE
                        OR expiry_date IS NULL
                        )
                      AND deleted = '0'
                    )
              WHEN search_category = 3
                THEN EXISTS (
                    SELECT 1
                    FROM library_content
                    WHERE id = "search_history"."entity_record_id"
                      AND STATUS = '2'
                      AND is_active = '1'
                      AND deleted = '0'
                    )
              WHEN search_category = 4
                THEN EXISTS (
                    SELECT 1
                    FROM library_directories
                    WHERE id = "search_history"."entity_record_id"
                      AND STATUS = '2'
                      AND is_active = '1'
                      AND deleted = '0'
                    )
              ELSE TRUE
              END
            )
        ) AS search
      WHERE "rn" = 1
      ORDER BY "search_date" DESC LIMIT 10
    `,
      {
        type: QueryTypes.SELECT,
      }
    );

    const trandingSearch = await dbContext.query(`select * FROM trending_search(${tokenRes.id})`, {
      type: QueryTypes.SELECT,
    });

    return resSuccess({
      data: {
        recentSearch: findSearchHistory,
        trandingSearch: trandingSearch,
      },
    });
  } catch (error) {
    throw error;
  }
};
