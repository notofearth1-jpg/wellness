import {
  clientEncryptData,
  generateId,
  replaceStringEnd,
  sanitizeSearchText,
} from './../utils/shared-functions';
import { DEBUG_MODE, DEBUG_MODE_RECIPIENT } from './../config/env.var';
import { Request } from 'express';
import {
  findSecondsDifferenceFromCurrentDate,
  generateRandomStringFromCharacters,
  getDaysPassedFromDate,
  getLocalDate,
  prepareMessageFromParams,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  resUnknownError,
} from '../utils/shared-functions';
import { jwtTokenRes } from '../helpers/jwt.helper';
import TrainerApplication, {
  ITrainerApplicationInstance,
} from '../model/trainer-application.model';
import {
  APPLICATION_STATUS,
  ID_LENGTH,
  QUESTIONNAIRE_TYPE,
  REVIEW_SECTION_STATUS,
  STATIC_ROLE,
  SYSTEM_CONFIGURATION_KEYS,
} from '../utils/app-enumeration';
import {
  APPLICATION_APPROVAL_EMAIL_SUBJECT,
  APPLICATION_CHANGE_REQUEST_NOTIFICATION_SUBJECT,
  APPLICATION_ID_PREFIX,
  APPLICATION_NOTIF_HOLD_MESSAGE,
  APPLICATION_NOTIF_HOLD_TITLE,
  APPLICATION_NOTIF_INTERVIEW_SCHEDULE_MESSAGE,
  APPLICATION_NOTIF_INTERVIEW_SCHEDULE_TITLE,
  APPLICATION_NOTIF_LOCK_MESSAGE,
  APPLICATION_NOTIF_LOCK_TITLE,
  APPLICATION_NOTIF_REVIEW_IN_PROGRESS_MESSAGE,
  APPLICATION_NOTIF_REVIEW_IN_PROGRESS_TITLE,
  APPLICATION_PARTIAL_APPROVAL_EMAIL_SUBJECT,
  APPLICATION_REJECTION_EMAIL_SUBJECT,
  APPLICATION_SUBMISSION_EMAIL_SUBJECT,
  APPLICATION_SUBMISSION_MESSAGE,
  CAN_NOT_GENERATE_KEYCODE,
  CAN_NOT_MODIFY_APPLICATION,
  CAN_NOT_MODIFY_APPLICATION_AFTER_APPROVED,
  CAN_NOT_RESUBMIT_APPLICATION,
  DEFAULT_STATUS_CODE_SUCCESS,
  INVALID_APPLICATION_STATUS,
  INVALID_CERTIFICATE_YEAR,
  KEYCODE_GENERATE_LIMIT_EXCEEDED,
  MULTIPLE_SECTION_FOR_THE_SAME_SECTION,
  REJECTION_DATE_NOT_FOUND_FOR_REJECTED_APPLICATION,
  RequireMessage,
  TRAINER_SKILLS_APPROVE,
  UNPROCESSABLE_ENTITY_CODE,
  createMessage,
  duplicateMessage,
  notFoundMessage,
} from '../utils/app-messages';
import State from '../model/state.model';
import GenderIdentity from '../model/gender-identity.model';
import Questionnaire, { QuestionnaireInstance } from '../model/questionnaire.model';
import { Op, QueryTypes, Sequelize } from 'sequelize';
import Address from '../model/address.model';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import {
  APPLICATION_KEYCODE_CHARACTERS,
  APPLICATION_STATUS_LABEL,
  APPLICATION_STATUS_LIST,
} from '../utils/app-constants';
import dbContext from '../config/dbContext';
import ApplicationReviewLogs, {
  IApplicationReviewLogsInstance,
} from '../model/application-review-logs.model';
import ServiceCategory from '../model/service-category.model';
import City from '../model/cite.model';
import { IAddCertificatePayload } from '../data/interfaces/common.interface';
import SystemConfigurations from '../model/system-configurations.model';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import {
  applicationApprovalEmail,
  applicationChangeRequestEmail,
  applicationPartiallyApprovalEmail,
  applicationSubmissionEmail,
  IDocumentRejection,
  trainerApplicationReSubmissionEmail,
  trainerApplicationSubmissionEmail,
} from './email-notification.service';
import { sendPushNotificationToTokens } from './push-notifications.service';
import NotificationTokens from '../model/notification-token.model';
import TrainerPreferredServiecType, {
  ISkill,
  ITrainerPreferredServiecType,
} from '../model/trainer-preferred-service-type.model';
import TrainerInformation from '../model/trainer-information.model';

interface IDuplicateTrainerHQDatavalues extends Omit<QuestionnaireInstance, 'dataValues'> {
  ids: { id: number; q_type: number }[];
  questionnaire_types: number[];
}
interface IDuplicateTrainerHQ extends QuestionnaireInstance {
  dataValues: IDuplicateTrainerHQDatavalues;
}

interface IUserTrainerApplication extends ITrainerApplicationInstance {
  dataValues: {
    ARL: IApplicationReviewLogsInstance['dataValues'][];
  } & ITrainerApplicationInstance['dataValues'];
}

interface ITrainerCreationOutcome {
  created: string;
  res_message: string;
  trainer_user_id: number;
}

export const saveUserTrainerApplication = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.id !== Number(req.params.user_id)) {
      return resUnauthorizedAccess();
    }

    let applicationToBeUpdate = null;
    applicationToBeUpdate = await TrainerApplication.findOne({
      order: [['created_date', 'DESC']],
      where: { user_id: tokenRes.id },
    });

    if (applicationToBeUpdate && applicationToBeUpdate.dataValues) {
      if (
        ![APPLICATION_STATUS.Draft, APPLICATION_STATUS.ChangeRequested].includes(
          applicationToBeUpdate.dataValues.application_status
        )
      ) {
        if (applicationToBeUpdate.dataValues.application_status === APPLICATION_STATUS.Rejected) {
          const resubmitDays = await getSystemConfigurationValueByKey(
            SYSTEM_CONFIGURATION_KEYS.ApplicationResubmitDays
          );
          if (!(resubmitDays && resubmitDays.dataValues)) {
            return resNotFound({ message: notFoundMessage('Resubmit days configuration value') });
          }

          if (!applicationToBeUpdate.dataValues.rejected_date) {
            return resUnknownError({
              message: REJECTION_DATE_NOT_FOUND_FOR_REJECTED_APPLICATION,
            });
          }

          const daysRemainToResubmit =
            Number(resubmitDays.dataValues.config_value) -
            getDaysPassedFromDate(applicationToBeUpdate.dataValues.rejected_date);
          if (daysRemainToResubmit > 0) {
            return resError({
              message: prepareMessageFromParams(CAN_NOT_RESUBMIT_APPLICATION, [
                ['days', daysRemainToResubmit + ' day' + (daysRemainToResubmit === 1 ? '' : 's')],
              ]),
              code: UNPROCESSABLE_ENTITY_CODE,
            });
          }
          applicationToBeUpdate = null;
        } else {
          return resError({ code: UNPROCESSABLE_ENTITY_CODE, message: CAN_NOT_MODIFY_APPLICATION });
        }
      }
    }

    const payload = req.body;
    if (payload.skill_set && payload.skill_set.length > 0) {
      const findServiceCategory = await ServiceCategory.findAll({
        where: { id: { [Op.in]: payload.skill_set }, deleted: '0', is_active: '1' },
      });
      if (findServiceCategory.length !== payload.skill_set.length) {
        return resNotFound({
          message: notFoundMessage('Skill'),
        });
      }
    }

    if (payload.preferred_location && payload.preferred_location.length > 0) {
      const findCities = await City.findAll({
        where: { id: { [Op.in]: payload.preferred_location } },
      });
      if (findCities.length !== payload.preferred_location.length) {
        return resNotFound({
          message: notFoundMessage('Preferred location'),
        });
      }
    }

    if (payload && payload.address && payload.address.state_id) {
      const findState = await State.findOne({
        where: { id: payload.address.state_id },
      });
      if (!(findState && findState.dataValues)) {
        return resNotFound({
          message: notFoundMessage('State'),
        });
      }
    }

    if (payload && payload.gender) {
      const finGender = await GenderIdentity.findOne({
        where: { id: payload.gender },
      });
      if (!(finGender && finGender.dataValues)) {
        return resNotFound({
          message: notFoundMessage('Gender'),
        });
      }
    }

    if (payload && payload.health_questionnaire) {
      const questionIds = payload.health_questionnaire.map(
        (item: { question_id: number }) => item.question_id
      );
      const findQuestions = await Questionnaire.findAll({
        where: { id: { [Op.in]: questionIds }, questionnaire_type: 2 },
      });
      if (findQuestions.length !== questionIds.length) {
        return resNotFound({
          message: notFoundMessage('Question'),
        });
      }
    }

    if (payload && payload.certificates) {
      const currentYear = getLocalDate().getFullYear();
      const maxYear = currentYear + 50;
      const minYear = currentYear - 50;
      for (let certificate of payload.certificates) {
        if (!(certificate.exp_year <= maxYear && certificate.exp_year >= minYear)) {
          return resBadRequest({
            message: prepareMessageFromParams(INVALID_CERTIFICATE_YEAR, [
              ['min_year', minYear.toString()],
              ['max_year', maxYear.toString()],
            ]),
          });
        }
      }

      const findCertServiceCategory = await ServiceCategory.findAll({
        where: {
          is_available_for_certificate: '1',
          deleted: '0',
          is_active: '1',
        },
      });
      const secrviceCategoryIds = findCertServiceCategory.map(
        (objService) => objService.dataValues.id
      );
      if (
        payload.certificates.filter(
          (objCertificate: IAddCertificatePayload) =>
            !secrviceCategoryIds.includes(objCertificate.type)
        ).length > 0
      ) {
        return resNotFound({
          message: notFoundMessage('Certificate type'),
        });
      }
    }

    if (!(applicationToBeUpdate && applicationToBeUpdate.dataValues)) {
      await TrainerApplication.create({
        user_id: tokenRes.id,
        application_content: req.body,
        application_status: APPLICATION_STATUS.Draft,
        created_by: tokenRes.id,
        created_date: getLocalDate(),
      });
    } else {
      await TrainerApplication.update(
        {
          user_id: tokenRes.id,
          application_content: req.body,
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        { where: { id: applicationToBeUpdate.dataValues.id } }
      );
    }

    const encryptRes = await clientEncryptData(JSON.stringify(req.body), req.headers?.['x-cck']);

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({ data: encryptRes.data });
  } catch (e) {
    throw e;
  }
};

export const getUserTrainerApplication = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes.id !== Number(req.params.user_id)) {
      return resUnauthorizedAccess();
    }

    let applicationToBeFetch;
    const application = await (<Promise<IUserTrainerApplication>>TrainerApplication.findOne({
      subQuery: false,
      order: [
        ['created_date', 'DESC'],
        [Sequelize.col('"ARL"."review_date"'), 'DESC'],
      ],
      where: { user_id: tokenRes.id },
      attributes: [
        'id',
        'application_status',
        'application_content',
        'submitted_date',
        'rejected_date',
      ],
      include: [
        {
          required: false,
          model: ApplicationReviewLogs,
          as: 'ARL',
          attributes: ['review_date', 'review_comment', 'section_review_status'],
          where: {
            review_status: {
              [Op.and]: {
                [Op.eq]: Sequelize.literal('"trainer_applications"."application_status"'),
                [Op.in]: [APPLICATION_STATUS.ChangeRequested, APPLICATION_STATUS.Rejected],
              },
            },
          },
        },
      ],
    }));

    if (application && application.dataValues) {
      if (application.dataValues.application_status === APPLICATION_STATUS.Rejected) {
        const resubmitDays = await getSystemConfigurationValueByKey(
          SYSTEM_CONFIGURATION_KEYS.ApplicationResubmitDays
        );
        if (!(resubmitDays && resubmitDays.dataValues)) {
          return resNotFound({ message: notFoundMessage('Resubmit days configuration value') });
        }

        if (!application.dataValues.rejected_date) {
          return resUnknownError({
            message: REJECTION_DATE_NOT_FOUND_FOR_REJECTED_APPLICATION,
          });
        }

        const daysRemainToResubmit =
          Number(resubmitDays.dataValues.config_value) -
          getDaysPassedFromDate(application.dataValues.rejected_date);
        if (daysRemainToResubmit > 0) {
          applicationToBeFetch = application;
        }
      } else {
        applicationToBeFetch = application;
      }
    }

    let applicationContent = applicationToBeFetch?.dataValues.application_content || null;
    let resApplication = applicationContent ? applicationContent : null;

    if (!applicationContent?.address) {
      const findAddress = await Address.findOne({
        where: { app_user_id: tokenRes.id, deleted: '0', is_default: '1' },
        attributes: [
          'address_line_1',
          'address_line_2',
          'address_line_3',
          'city',
          'state_id',
          'postcode',
        ],
      });
      if (findAddress && findAddress.dataValues) {
        resApplication = {
          ...(resApplication ? resApplication : {}),
          address: findAddress.dataValues,
        };
      }
    }

    if (!applicationContent?.gender || !applicationContent?.dob) {
      const findUserInformation = await UserInformation.findOne({
        where: { app_user_id: tokenRes.id },
        attributes: ['gender_id', 'dob'],
      });
      if (
        findUserInformation &&
        findUserInformation.dataValues &&
        (findUserInformation.dataValues.gender_id || findUserInformation.dataValues.dob)
      ) {
        resApplication = {
          ...(resApplication ? resApplication : {}),
          gender:
            applicationContent?.gender || findUserInformation.dataValues.gender_id || undefined,
          dob: applicationContent?.dob || findUserInformation.dataValues.dob || undefined,
        };
      }
    }

    if (!applicationContent?.health_questionnaire) {
      let duplicateTrainerHQ = await (<Promise<IDuplicateTrainerHQ[]>>Questionnaire.findAll({
        attributes: [
          'question',
          [
            Sequelize.literal(
              `json_agg(json_build_object('id', id, 'q_type', questionnaire_type))`
            ),
            'ids',
          ],
          [Sequelize.literal('json_agg(questionnaire_type)'), 'questionnaire_types'],
        ],
        group: 'question',
        having: Sequelize.literal('count(question) > 1'),
      }));

      duplicateTrainerHQ = duplicateTrainerHQ.filter((objHQ) =>
        objHQ.dataValues.questionnaire_types.includes(QUESTIONNAIRE_TYPE.TrainerHealth)
      );

      if (duplicateTrainerHQ.length > 0) {
        const userQA = await UserInformation.findOne({
          where: { app_user_id: tokenRes.id },
        });
        if (userQA && userQA.dataValues && userQA.dataValues.health_questionnaire) {
          let questionId;
          let resHealthQuestionnaire = [];
          let relatedAnswer;
          for (const objTrainerHQ of duplicateTrainerHQ) {
            relatedAnswer = userQA.dataValues.health_questionnaire.find((objQuestion) =>
              objTrainerHQ.dataValues.ids
                .map((objIds) => objIds.id)
                .includes(objQuestion.question_id)
            );
            if (relatedAnswer) {
              questionId = objTrainerHQ.dataValues.ids.find(
                (objIds) => objIds.q_type === QUESTIONNAIRE_TYPE.TrainerHealth
              )?.id;
              if (questionId) {
                resHealthQuestionnaire.push({
                  question_id: questionId,
                  answer: relatedAnswer.answer,
                });
              }
            }
          }
          if (resHealthQuestionnaire.length > 0) {
            resApplication = {
              ...(resApplication ? resApplication : {}),
              health_questionnaire: resHealthQuestionnaire,
            };
          }
        }
      }
    }

    if (applicationContent?.certificates) {
      const certificateTypeIds = applicationContent?.certificates.map((obj) => obj.type);
      const certificateServiceCategory = await ServiceCategory.findAll({
        where: { id: { [Op.in]: certificateTypeIds } },
      });
      resApplication = {
        ...(resApplication ? resApplication : {}),
        certificates: applicationContent.certificates.map((objCert) => ({
          ...objCert,
          category_name:
            certificateServiceCategory.find((obj) => obj.dataValues.id === objCert.type)
              ?.category_title || '',
        })),
      };
    }

    const encryptRes = await clientEncryptData(
      JSON.stringify({
        id: applicationToBeFetch?.dataValues.id || null,
        application_content: resApplication,
        application_status:
          applicationToBeFetch?.dataValues.application_status || APPLICATION_STATUS.Draft,
        submitted_date: applicationToBeFetch?.dataValues.submitted_date
          ? applicationToBeFetch.dataValues.submitted_date
          : null,
        review:
          applicationToBeFetch?.dataValues.ARL && applicationToBeFetch?.dataValues.ARL.length > 0
            ? applicationToBeFetch?.dataValues.ARL[0]
            : null,
        application_id: applicationToBeFetch?.dataValues.id
          ? generateId(
              APPLICATION_ID_PREFIX,
              applicationToBeFetch.dataValues.id.toString(),
              ID_LENGTH.Application
            )
          : null,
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

export const generateApplicationKeyCode = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const application = await TrainerApplication.findOne({
      where: { id: req.params.application_id, user_id: tokenRes.id },
    });

    if (!(application && application.dataValues)) {
      return resNotFound({ message: notFoundMessage('Applicaion') });
    }

    if (
      ![APPLICATION_STATUS.Draft, APPLICATION_STATUS.ChangeRequested].includes(
        application.dataValues.application_status
      )
    ) {
      return resError({ code: UNPROCESSABLE_ENTITY_CODE, message: CAN_NOT_GENERATE_KEYCODE });
    }

    if (
      application.dataValues.keycode &&
      application.dataValues.keycode_expiry &&
      getLocalDate() < application.dataValues.keycode_expiry
    ) {
      return resSuccess({
        data: {
          keycode: application.dataValues.keycode,
          keycode_expiry_seconds: findSecondsDifferenceFromCurrentDate(
            application.dataValues.keycode_expiry
          ),
        },
      });
    }

    const keycodeRefreshLimit = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.KeycodeRefreshLimit
    );
    if (!(keycodeRefreshLimit && keycodeRefreshLimit.dataValues)) {
      return resNotFound({ message: notFoundMessage('Keycode refresh limit configuration value') });
    }

    if (
      application.dataValues.keycode_generated_count &&
      application.dataValues.keycode_generated_count >=
        Number(keycodeRefreshLimit.dataValues.config_value)
    ) {
      const trn = await dbContext.transaction();
      try {
        await TrainerApplication.update(
          {
            application_status: APPLICATION_STATUS.Locked,
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
          },
          { where: { id: application.dataValues.id }, transaction: trn }
        );

        await ApplicationReviewLogs.create(
          {
            application_id: application.dataValues.id,
            review_date: getLocalDate(),
            review_status: APPLICATION_STATUS.Locked,
            reviewed_by: tokenRes.id,
          },
          { transaction: trn }
        );

        try {
          await notifyUserOnChange(
            tokenRes.id,
            APPLICATION_NOTIF_LOCK_TITLE,
            APPLICATION_NOTIF_LOCK_MESSAGE
          );
        } catch (e) {}

        await trn.commit();
        return resError({
          code: UNPROCESSABLE_ENTITY_CODE,
          message: KEYCODE_GENERATE_LIMIT_EXCEEDED,
        });
      } catch (e) {
        await trn.rollback();
        throw e;
      }
    }

    const keycodeExpiryMinutes = await getSystemConfigurationValueByKey(
      SYSTEM_CONFIGURATION_KEYS.KeycodeExpiryMinutes
    );
    if (!(keycodeExpiryMinutes && keycodeExpiryMinutes.dataValues)) {
      return resNotFound({
        message: notFoundMessage('Keycode expiry minutes configuration value'),
      });
    }

    let expiryTime = getLocalDate();
    expiryTime.setMinutes(
      expiryTime.getMinutes() + Number(keycodeExpiryMinutes.dataValues.config_value)
    );
    const keycode = generateRandomStringFromCharacters(APPLICATION_KEYCODE_CHARACTERS, 6);

    await TrainerApplication.update(
      {
        keycode: keycode,
        keycode_expiry: expiryTime,
        keycode_generated_count: (application.dataValues.keycode_generated_count || 0) + 1,
        modified_by: tokenRes.id,
        modified_date: getLocalDate(),
      },
      { where: { id: application.dataValues.id } }
    );

    return resSuccess({
      data: {
        keycode,
        keycode_expiry_seconds: findSecondsDifferenceFromCurrentDate(expiryTime),
      },
    });
  } catch (e) {
    throw e;
  }
};

const applicationStatusLabelLiteral = (statusFieldName: string) =>
  Sequelize.literal(
    `CASE ${statusFieldName} 
      WHEN ${APPLICATION_STATUS.Draft} THEN '${APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Draft]}'
      WHEN ${APPLICATION_STATUS.SubmittedForReview} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.SubmittedForReview]
    }'
      WHEN ${APPLICATION_STATUS.ReviewInProgress} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.ReviewInProgress]
    }'
      WHEN ${APPLICATION_STATUS.ChangeRequested} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.ChangeRequested]
    }'
      WHEN ${APPLICATION_STATUS.ScheduledInterview} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.ScheduledInterview]
    }'
      WHEN ${APPLICATION_STATUS.Hold} THEN '${APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Hold]}'
      WHEN ${APPLICATION_STATUS.Rejected} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Rejected]
    }'
      WHEN ${APPLICATION_STATUS.Approved} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Approved]
    }'
      WHEN ${APPLICATION_STATUS.Archive} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Archive]
    }'
      WHEN ${APPLICATION_STATUS.Locked} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.Locked]
    }'
    WHEN ${APPLICATION_STATUS.PartialApproved} THEN '${
      APPLICATION_STATUS_LABEL[APPLICATION_STATUS.PartialApproved]
    }'
      ELSE 'Unknown' 
      END`
  );

export const getAllApplications = async (req: any) => {
  try {
    let {
      perPageRows,
      currentPage,
      orderBy,
      sortBy,
      search,
      status,
      submitted_from_date,
      submitted_to_date,
    } = req.query;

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

    if (status && !APPLICATION_STATUS_LIST.includes(Number(status))) {
      return resBadRequest({ message: INVALID_APPLICATION_STATUS });
    }

    const applicationListWhere = [
      search
        ? Sequelize.where(Sequelize.col('"app_user->UI"."full_name"'), {
            [Op.iLike]: `%${sanitizeSearchText(search)}%`,
          })
        : {},
      status
        ? {
            application_status: status,
          }
        : {
            application_status: {
              [Op.notIn]: [
                APPLICATION_STATUS.Approved,
                APPLICATION_STATUS.Rejected,
                APPLICATION_STATUS.Archive,
              ],
            },
          },
      submitted_from_date
        ? { submitted_date: { [Op.gte]: submitted_from_date + 'T00:00:00' } }
        : {},
      submitted_to_date ? { submitted_date: { [Op.lte]: submitted_to_date + 'T23:59:59' } } : {},
    ];

    const applicationListInclude = [
      {
        model: AppUser,
        attributes: [],
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
        ],
      },
      {
        model: AppUser,
        attributes: [],
        as: 'CB',
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
        ],
      },
      {
        model: AppUser,
        attributes: [],
        as: 'MB',
        include: [
          {
            model: UserInformation,
            as: 'UI',
            attributes: [],
          },
        ],
      },
    ];

    const totalItems = await TrainerApplication.count({
      where: applicationListWhere,
      include: applicationListInclude,
    });

    data.totalItems = Number(totalItems);

    const applications = await TrainerApplication.findAll({
      attributes: [
        'id',
        'submitted_date',
        'application_content',
        'application_status',
        [applicationStatusLabelLiteral('application_status'), 'application_status_label'],
        'rejected_date',
        'assessment_notes',
        'created_date',
        [Sequelize.literal('"CB->UI"."full_name"'), 'created_by'],
        'modified_date',
        [Sequelize.literal('"MB->UI"."full_name"'), 'modified_by'],
        [Sequelize.literal('"app_user->UI"."full_name"'), 'applicant_name'],
        [Sequelize.literal('"app_user"."deleted"'), 'is_user_deleted'],
        [
          Sequelize.literal(
            `(SELECT gender_title FROM gender_identity WHERE id=(application_content ->> 'gender')::integer)`
          ),
          'gender_label',
        ],
        [
          Sequelize.literal(`(
            CASE WHEN application_content ->> 'preferred_location' IS NOT NULL 
              THEN (SELECT ARRAY_AGG(city_name) AS name FROM cities 
                WHERE id IN (
                  (SELECT UNNEST(STRING_TO_ARRAY(REGEXP_REPLACE(application_content ->> 'preferred_location', '\\[|\\]', '', 'g'), ',')::int[])))
                )
              ELSE '{}'
            END)`),
          'preferred_location_label',
        ],
      ],
      include: applicationListInclude,
      where: applicationListWhere,
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
    });

    const processedApplications = applications.map((app) => ({
      ...app.dataValues,
      application_id: generateId(APPLICATION_ID_PREFIX, app.id.toString(), ID_LENGTH.Application),
    }));

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    const encryptRes = await clientEncryptData(
      JSON.stringify({
        pagination: data,
        item: processedApplications,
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

function addApprovalStatus(
  skillSet: ISkill[],
  trainerPreferredTypes: ITrainerPreferredServiecType[]
) {
  return skillSet.map((skill: any) => {
    const trainerType = trainerPreferredTypes.find((tt) => tt.service_category_id === skill.id);
    return {
      ...skill,
      isApprove: trainerType?.is_approved,
    };
  });
}

export const getApplication = async (req: any) => {
  try {
    const application = await TrainerApplication.findOne({
      where: { id: req.params.application_id },
      attributes: [
        'id',
        'submitted_date',
        'user_id',
        [
          Sequelize.literal(`
            "application_content"::jsonb ||
              jsonb_build_object(
                'gender_label',
                (SELECT gender_title FROM gender_identity WHERE id=(application_content ->> 'gender')::integer),

                'preferred_location_label', CASE WHEN application_content ->> 'preferred_location' IS NOT NULL
                THEN (
                  SELECT jsonb_agg(city_name)
                  FROM cities
                  WHERE id IN (
                    SELECT UNNEST(
                      STRING_TO_ARRAY(
                        REGEXP_REPLACE(application_content ->> 'preferred_location', '\\[|\\]', '', 'g'),
                        ','
                      )::int[]
                    )
                  )
                ) ELSE '[]'::jsonb END,

                'skill_set', CASE WHEN application_content ->> 'skill_set' IS NOT NULL
                THEN (
                  SELECT jsonb_agg(
                    jsonb_build_object('id', id, 'title', category_title)
                  )
                  FROM service_category
                  WHERE id IN (
                    SELECT UNNEST(
                      STRING_TO_ARRAY(
                        REGEXP_REPLACE(application_content ->> 'skill_set', '\\[|\\]', '', 'g'),
                        ','
                      )::int[]
                    )
                  )
                ) ELSE '[]'::jsonb END
              )
          `),
          'application_content',
        ],
        'keycode',
        'keycode_expiry',
        'keycode_generated_count',
        'application_status',
        'rejected_date',
        'assessment_notes',
        'created_date',
        [Sequelize.literal('"CB->UI"."full_name"'), 'created_by'],
        'modified_date',
        [Sequelize.literal('"MB->UI"."full_name"'), 'modified_by'],
        [Sequelize.literal('"app_user->UI"."full_name"'), 'applicant_name'],
        [Sequelize.literal('"app_user->UI"."email"'), 'email'],
        [Sequelize.literal('"app_user"."username"'), 'phone'],
      ],
      include: [
        {
          model: AppUser,
          attributes: [],
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          attributes: [],
          as: 'CB',
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          attributes: [],
          as: 'MB',
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
      ],
    });

    if (!(application && application.dataValues)) {
      return resNotFound({ message: notFoundMessage('Application') });
    }

    if (
      application.dataValues.application_status === APPLICATION_STATUS.Approved ||
      application.dataValues.application_status === APPLICATION_STATUS.PartialApproved
    ) {
      const existingUser = await AppUser.findOne({
        where: {
          id: application.dataValues.user_id,
        },
      });

      if (!existingUser) {
        return resNotFound({ message: notFoundMessage('User') });
      }

      const existingUserWithTrainer = await AppUser.findOne({
        where: {
          username: existingUser.dataValues.username,
          role_id: STATIC_ROLE.Trainer,
        },
      });

      if (!existingUserWithTrainer) {
        return resNotFound({ message: notFoundMessage('Trainer') });
      }

      const existingTrainerPreferredType = await TrainerPreferredServiecType.findAll({
        where: {
          user_id: existingUserWithTrainer.dataValues.id,
          deleted: '0',
          is_active: '1',
        },
      });

      if (application.application_content?.skill_set) {
        application.application_content.skill_set = addApprovalStatus(
          application.application_content.skill_set as unknown as ISkill[],
          existingTrainerPreferredType
        );
      }
    }

    const encryptRes = await clientEncryptData(
      JSON.stringify({
        ...application.dataValues,
        application_id: generateId(
          APPLICATION_ID_PREFIX,
          application.dataValues.id.toString(),
          ID_LENGTH.Application
        ),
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

const updateTrainerSkillSet = async (
  userId: number,
  trn: any,
  skillSet: number[],
  tokenID: number
) => {
  const existingServiceCategory = await ServiceCategory.findAll({
    where: {
      id: { [Op.in]: skillSet },
      deleted: '0',
    },
  });

  if (skillSet.length !== existingServiceCategory.length) {
    return resNotFound({ message: notFoundMessage('Service Category') });
  }

  const existingUser = await AppUser.findOne({
    where: {
      id: userId,
      deleted: '0',
    },
    transaction: trn,
  });

  if (!existingUser) {
    return resNotFound({ message: notFoundMessage('User') });
  }

  const existingUserWithTrainer = await AppUser.findOne({
    where: {
      username: existingUser.dataValues.username,
      role_id: STATIC_ROLE.Trainer,
      deleted: '0',
    },
    transaction: trn,
  });

  if (!existingUserWithTrainer) {
    return resNotFound({ message: notFoundMessage('Trainer') });
  }

  const existingTrainer = await TrainerInformation.findOne({
    where: {
      app_user_id: existingUserWithTrainer.dataValues.id,
      deleted: '0',
    },
    transaction: trn,
  });

  if (!existingTrainer) {
    return resNotFound({ message: notFoundMessage('Trainer') });
  }

  try {
    await TrainerPreferredServiecType.update(
      {
        deleted: '0',
        modified_date: getLocalDate(),
        modified_by: tokenID,
        approved_by: tokenID,
        approved_date: getLocalDate(),
        is_approved: '1',
      },
      {
        where: {
          trainer_id: existingTrainer.dataValues.id,
          service_category_id: { [Op.in]: skillSet },
          user_id: existingTrainer.dataValues.app_user_id,
        },
        transaction: trn,
      }
    );

    await TrainerPreferredServiecType.update(
      {
        deleted: '0',
        modified_date: getLocalDate(),
        modified_by: tokenID,
        approved_by: null,
        approved_date: null,
        is_approved: '0',
      },
      {
        where: {
          trainer_id: existingTrainer.dataValues.id,
          service_category_id: { [Op.notIn]: skillSet },
          user_id: existingTrainer.dataValues.app_user_id,
        },
        transaction: trn,
      }
    );

    return resSuccess({ message: TRAINER_SKILLS_APPROVE });
  } catch (e: any) {
    throw e;
  }
};

export const changeApplicationStatus = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { status, reason, section_review_status, skill_set } = req.body;
    const applicationToBeUpdate = await TrainerApplication.findOne({
      where: [
        { id: req.params.application_id },
        tokenRes.role_id === STATIC_ROLE.Customer ? { user_id: tokenRes.id } : {},
      ],
    });

    if (!(applicationToBeUpdate && applicationToBeUpdate.dataValues)) {
      return resNotFound({ message: notFoundMessage('Application') });
    }

    if (
      applicationToBeUpdate &&
      applicationToBeUpdate.dataValues.application_status === APPLICATION_STATUS.PartialApproved
    ) {
      const trn = await dbContext.transaction();
      try {
        const updateTrainerSkill = await updateTrainerSkillSet(
          applicationToBeUpdate.dataValues.user_id,
          trn,
          skill_set,
          tokenRes.id
        );

        if (updateTrainerSkill.code !== DEFAULT_STATUS_CODE_SUCCESS) {
          await trn.rollback();
          return updateTrainerSkill;
        }

        await TrainerApplication.update(
          {
            application_status: status,
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
            assessment_notes: reason,
          },

          { where: { id: applicationToBeUpdate.dataValues.id }, transaction: trn }
        );

        await ApplicationReviewLogs.create(
          {
            application_id: applicationToBeUpdate.dataValues.id,
            review_date: getLocalDate(),
            review_status: status,
            review_comment: reason,
            section_review_status: section_review_status,
            reviewed_by: tokenRes.id,
          },
          { transaction: trn }
        );

        await trn.commit();

        try {
          sendApplicationEmail(
            applicationToBeUpdate?.dataValues.application_status,
            status,
            applicationToBeUpdate?.dataValues.user_id,
            tokenRes.role_id,
            {
              notes: reason,
              skillset: applicationToBeUpdate.dataValues.application_content?.skill_set,
              is_marketing_partner:
                applicationToBeUpdate.dataValues.application_content?.is_marketing_partner,
            }
          );
        } catch {}

        return resSuccess();
      } catch (e: any) {
        throw e;
      }
    }

    if (
      [APPLICATION_STATUS.Rejected, APPLICATION_STATUS.Approved].includes(
        applicationToBeUpdate.dataValues.application_status
      )
    ) {
      return resBadRequest({ message: CAN_NOT_MODIFY_APPLICATION });
    }

    if (tokenRes.role_id === STATIC_ROLE.Customer) {
      if (
        ![APPLICATION_STATUS.Draft, APPLICATION_STATUS.ChangeRequested].includes(
          applicationToBeUpdate.dataValues.application_status
        )
      ) {
        return resBadRequest({ message: CAN_NOT_MODIFY_APPLICATION });
      }

      if (status !== APPLICATION_STATUS.SubmittedForReview) {
        return resBadRequest({ message: INVALID_APPLICATION_STATUS });
      }
    } else {
      if (
        [
          APPLICATION_STATUS.ChangeRequested,
          APPLICATION_STATUS.Hold,
          APPLICATION_STATUS.Rejected,
          APPLICATION_STATUS.Archive,
        ].includes(status)
      ) {
        if (!reason) {
          return resBadRequest({ message: RequireMessage('Reason') });
        }
      }

      if (section_review_status) {
        let sectionList: number[] = [];
        for (const reviewSection of section_review_status) {
          if (sectionList.includes(reviewSection.section)) {
            return resBadRequest({ message: MULTIPLE_SECTION_FOR_THE_SAME_SECTION });
          }
          sectionList.push(reviewSection.section);
          if (reviewSection.status === REVIEW_SECTION_STATUS.Rejected && !reviewSection.reason) {
            return resBadRequest({ message: RequireMessage('Section review reason') });
          }
        }
      }
    }
    const trn = await dbContext.transaction();

    try {
      await TrainerApplication.update(
        {
          application_status: status,
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
          ...(APPLICATION_STATUS.Draft === status
            ? {
                keycode: null,
                keycode_expiry: null,
                keycode_generated_count: null,
              }
            : {}),
          ...(APPLICATION_STATUS.Rejected === status ||
          APPLICATION_STATUS.Approved === status ||
          APPLICATION_STATUS.PartialApproved === status
            ? { assessment_notes: reason }
            : {}),
          ...(APPLICATION_STATUS.Rejected === status ? { rejected_date: getLocalDate() } : {}),
          ...(APPLICATION_STATUS.SubmittedForReview === status
            ? { submitted_date: getLocalDate() }
            : {}),
        },
        { where: { id: applicationToBeUpdate.dataValues.id }, transaction: trn }
      );

      await ApplicationReviewLogs.create(
        {
          application_id: applicationToBeUpdate.dataValues.id,
          review_date: getLocalDate(),
          review_status: status,
          review_comment: reason,
          section_review_status: section_review_status,
          reviewed_by: tokenRes.id,
        },
        { transaction: trn }
      );

      if (APPLICATION_STATUS.Approved === status || APPLICATION_STATUS.PartialApproved === status) {
        const trainerCreationOutcome: ITrainerCreationOutcome[] = await dbContext.query(
          `select * FROM create_trainer('${applicationToBeUpdate.dataValues.id}')`,
          {
            type: QueryTypes.SELECT,
            transaction: trn,
          }
        );

        if (
          trainerCreationOutcome &&
          trainerCreationOutcome[0] &&
          trainerCreationOutcome[0].created === '0'
        ) {
          await trn.rollback();
          return resError({ message: trainerCreationOutcome[0].res_message });
        } else {
          const updateTrainerSkill = await updateTrainerSkillSet(
            applicationToBeUpdate.dataValues.user_id,
            trn,
            skill_set,
            tokenRes.id
          );

          if (updateTrainerSkill.code !== DEFAULT_STATUS_CODE_SUCCESS) {
            await trn.rollback();
            return updateTrainerSkill;
          }
        }
      }

      await trn.commit();

      try {
        sendApplicationEmail(
          applicationToBeUpdate?.dataValues.application_status,
          status,
          applicationToBeUpdate?.dataValues.user_id,
          tokenRes.role_id,
          {
            notes: reason,
            skillset: applicationToBeUpdate.dataValues.application_content?.skill_set,
            is_marketing_partner:
              applicationToBeUpdate.dataValues.application_content?.is_marketing_partner,
          }
        );
      } catch {}

      return resSuccess();
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (e) {
    throw e;
  }
};

const sendApplicationEmail = async (
  previousStatus: APPLICATION_STATUS,
  currentStatus: APPLICATION_STATUS,
  coustomer_id: number,
  role_id: number,
  additional_info: {
    notes: string;
    documents_required?: IDocumentRejection[];
    skillset?: number[];
    is_marketing_partner?: boolean;
  }
) => {
  const getCustomerUserInfo = await UserInformation.findOne({
    where: {
      app_user_id: coustomer_id,
    },
  });
  const getAdminEmail = await AppUser.findOne({
    where: {
      role_id: STATIC_ROLE.SuperAdmin,
    },
  });
  const adminMail = getAdminEmail?.dataValues.username;
  const coustomerName = getCustomerUserInfo?.dataValues.full_name
    ? getCustomerUserInfo?.dataValues.full_name
    : 'Customer';
  const coustmerEmail = getCustomerUserInfo?.dataValues.email;
  try {
    if (role_id === STATIC_ROLE.Customer) {
      if (
        previousStatus === APPLICATION_STATUS.Draft &&
        currentStatus === APPLICATION_STATUS.SubmittedForReview
      ) {
        if (coustmerEmail) {
          await applicationSubmissionEmail(
            { user_name: coustomerName },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
        }
        let skill_set = undefined;
        if (additional_info.skillset) {
          const skills = await ServiceCategory.findAll({
            where: {
              id: { [Op.in]: additional_info.skillset },
            },
          });
          skill_set = skills.map((order) => order.category_title);
        }
        skill_set = skill_set?.join(', ');
        const is_marketer = additional_info.is_marketing_partner ? 'Yes' : 'No';
        //send to admin
        if (adminMail)
          await trainerApplicationSubmissionEmail(
            { trainer_name: coustomerName, is_marketing_partner: is_marketer, skills: skill_set },
            adminMail
          );
      }
      if (
        previousStatus === APPLICATION_STATUS.ChangeRequested &&
        currentStatus === APPLICATION_STATUS.SubmittedForReview
      ) {
        if (adminMail)
          await trainerApplicationReSubmissionEmail({ trainer_name: coustomerName }, adminMail);
        if (coustmerEmail) {
          await applicationSubmissionEmail(
            { user_name: coustomerName },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
        }
      }
    } else if (role_id === STATIC_ROLE.SuperAdmin) {
      if (currentStatus === APPLICATION_STATUS.ChangeRequested) {
        if (coustmerEmail)
          await applicationChangeRequestEmail(
            {
              username: coustomerName,
              note: additional_info.notes ? replaceStringEnd(additional_info.notes) : '',
              document_rejection: additional_info.documents_required,
            },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
        //NEED to ADD document REJECTION EMAIL
      } else if (currentStatus === APPLICATION_STATUS.Rejected) {
        if (coustmerEmail)
          await applicationApprovalEmail(
            { username: coustomerName },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
      } else if (currentStatus === APPLICATION_STATUS.PartialApproved) {
        if (coustmerEmail)
          await applicationPartiallyApprovalEmail(
            { username: coustomerName },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
      } else if (currentStatus === APPLICATION_STATUS.Approved) {
        if (coustmerEmail)
          await applicationApprovalEmail(
            { username: coustomerName },
            !DEBUG_MODE ? coustmerEmail : DEBUG_MODE_RECIPIENT
          );
      }
    }
  } catch (e) {}

  try {
    switch (currentStatus) {
      case APPLICATION_STATUS.SubmittedForReview:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_SUBMISSION_EMAIL_SUBJECT,
          APPLICATION_SUBMISSION_MESSAGE
        );
        break;
      case APPLICATION_STATUS.ReviewInProgress:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_NOTIF_REVIEW_IN_PROGRESS_TITLE,
          APPLICATION_NOTIF_REVIEW_IN_PROGRESS_MESSAGE
        );
        break;
      case APPLICATION_STATUS.ChangeRequested:
        await notifyUserOnChange(
          coustomer_id,
          prepareMessageFromParams(APPLICATION_CHANGE_REQUEST_NOTIFICATION_SUBJECT, [
            ['username', coustomerName],
          ]),
          additional_info.notes ? additional_info.notes : ''
        );
        break;
      case APPLICATION_STATUS.ScheduledInterview:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_NOTIF_INTERVIEW_SCHEDULE_TITLE,
          APPLICATION_NOTIF_INTERVIEW_SCHEDULE_MESSAGE
        );
        break;
      case APPLICATION_STATUS.Hold:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_NOTIF_HOLD_TITLE,
          APPLICATION_NOTIF_HOLD_MESSAGE
        );
        break;
      case APPLICATION_STATUS.Rejected:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_REJECTION_EMAIL_SUBJECT,
          additional_info.notes ? additional_info.notes : ''
        );
        break;
      case APPLICATION_STATUS.PartialApproved:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_PARTIAL_APPROVAL_EMAIL_SUBJECT,
          additional_info.notes ? additional_info.notes : ''
        );
        break;
      case APPLICATION_STATUS.Approved:
        await notifyUserOnChange(
          coustomer_id,
          APPLICATION_APPROVAL_EMAIL_SUBJECT,
          additional_info.notes ? additional_info.notes : ''
        );
        break;
    }
  } catch (e) {}
};

export const notifyUserOnChange = async (
  user_id: number,
  notification_message: string,
  notification_body: string
) => {
  try {
    const notificationTokens = await NotificationTokens.findOne({
      attributes: ['fcm_token'],
      include: {
        model: AppUser,
        attributes: [],
        as: 'app_users',
      },
      where: {
        user_id: user_id,
      },
    });
    if (notificationTokens?.dataValues?.fcm_token)
      await sendPushNotificationToTokens(
        [notificationTokens?.dataValues?.fcm_token],
        notification_message,
        notification_body
      );
  } catch (e) {
    throw e;
  }
};

export const getApplicationReviewLogs = async (req: Request) => {
  try {
    const application = await TrainerApplication.findOne({
      where: { id: req.params.application_id },
    });
    if (!(application && application.dataValues)) {
      return resNotFound({ message: notFoundMessage('application') });
    }

    const applicationReviewLogs = await ApplicationReviewLogs.findAll({
      order: [['review_date', 'DESC']],
      where: { application_id: req.params.application_id },
      include: [
        {
          model: AppUser,
          as: 'reviewer',
          attributes: [],
          include: [
            {
              model: UserInformation,
              as: 'UI',
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'review_date',
        'review_status',
        'review_comment',
        'section_review_status',
        [applicationStatusLabelLiteral('review_status'), 'review_status_label'],
        [Sequelize.literal(`"reviewer->UI"."full_name"`), 'reviewed_by'],
      ],
    });

    return resSuccess({ data: applicationReviewLogs });
  } catch (e) {
    throw e;
  }
};
