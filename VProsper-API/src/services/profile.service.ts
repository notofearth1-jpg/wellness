import { clientEncryptData } from './../utils/shared-functions';
import { Request } from 'express';
import {
  getLocalDate,
  prepareMessageFromParams,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
} from '../utils/shared-functions';
import Relation from '../model/relation.model';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INVALID_USER_INFO_TYPE,
  FIELD_NOT_FOUND,
  STATE_NOT_FOUND_FOR_COUNTRY,
  DELETE_DEFAULT_ADDRESS,
  ADDRESS_DELETE_SUCCESS,
  ADDRESS_DEFAULT_SUCCESS,
  REQUIRED_ERROR_MESSAGE,
  notFoundMessage,
  NOT_FOUND,
  RequireMessage,
  failDeleteMessage,
  YOUR_ACCOUNT_DELETED,
  CAN_NOT_DELETE_ACCOUNT,
  USER_DELETE_THEIR_ACCOUNT,
  INVALID_ADDRES_ZIPCODE,
} from '../utils/app-messages';
import Country from '../model/country.model';
import State from '../model/state.model';
import { APPLICATION_STATUS, STATIC_ROLE, USER_INFO_TYPE } from '../utils/app-enumeration';
import GenderIdentity from '../model/gender-identity.model';
import Questionnaire from '../model/questionnaire.model';
import { Op, QueryTypes, Sequelize, Transaction } from 'sequelize';
import Language from '../model/language.model';
import {
  IAddressOption,
  IAlternateOption,
  IGenderOption,
  ILanguageOption,
  IHealthQuestionnaireOption,
  TUserInformationOption,
  ISaveUserDetailsPayload,
  ICategoryOption,
} from '../data/interfaces/profile.interface';
import Interest from '../model/interest.model';
import { jwtTokenRes, verifyJWT } from '../helpers/jwt.helper';
import Address from '../model/address.model';
import dbContext from '../config/dbContext';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { USER_STATUS } from '../utils/app-constants';
import AppMedia, { EntityType } from '../model/app-media.model';
import TrainerInformation from '../model/trainer-information.model';
import TrainerPreferredServiecType from '../model/trainer-preferred-service-type.model';
import ServiceCategory from '../model/service-category.model';
import TrainerPreferredLocations from '../model/trainer-preferred-locations.model';
import City from '../model/cite.model';
import { sendAndUpdateOTP } from '../helpers/sms-helper';
import { sendRegistrationEmail } from './email-notification.service';
import {
  DEBUG_MODE,
  DEBUG_MODE_RECIPIENT,
  GEOCODING_API_KEY,
  GEO_CODING_API_ENDPOINT,
} from '../config/env.var';
import Session from '../model/session.model';
import Service from '../model/service.model';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import UserApplicationAccessState from '../model/user-application-access-state';
import TrainerApplication from '../model/trainer-application.model';
import ApplicationReviewLogs from '../model/application-review-logs.model';
import axios from 'axios';

export const alternatOptionValidation = async (option: IAlternateOption) => {
  const { type, value } = option;
  const findRelation = await Relation.findOne({
    where: { id: value.relation_id },
  });
  if (!(findRelation && findRelation.dataValues)) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Relation']]),
    });
  }
  return resSuccess();
};

export const addressOptionValidation = async (option: IAddressOption, appUserId: number | null) => {
  const { type, value } = option;

  if (value.id) {
    const addressToBeUpdate = await Address.findOne({
      where: {
        id: value.id,
        ...(appUserId ? { app_user_id: appUserId } : {}),
        deleted: '0',
      },
    });
    if (!(addressToBeUpdate && addressToBeUpdate.dataValues)) {
      return resNotFound({
        message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Address']]),
      });
    }
  }

  const findCountry = await Country.findOne({
    where: { id: value.country_id },
  });
  if (!(findCountry && findCountry.dataValues)) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Country']]),
    });
  }

  const findState = await State.findOne({
    where: { id: value.state_id, country_id: value.country_id },
  });
  if (!(findState && findState.dataValues)) {
    return resNotFound({
      message: STATE_NOT_FOUND_FOR_COUNTRY,
    });
  }
  return resSuccess();
};

export const genderOptionValidation = async (option: IGenderOption) => {
  const { type, value } = option;
  const finGender = await GenderIdentity.findOne({
    where: { id: value },
  });
  if (!(finGender && finGender.dataValues)) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Gender']]),
    });
  }
  return resSuccess();
};

export const healthQuestionnaireValidation = async (option: IHealthQuestionnaireOption) => {
  const { type, value } = option;
  const questionIds = value.map((item) => item.question_id);
  const findQuestions = await Questionnaire.findAll({
    where: { id: { [Op.in]: questionIds } },
  });
  if (findQuestions.length !== questionIds.length) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Question']]),
    });
  }
  return resSuccess();
};

export const categoryOptionValidation = async (option: ICategoryOption) => {
  const { type, value } = option;
  const findCategory = await ServiceCategory.findAll({
    where: { id: { [Op.in]: value }, is_active: '1', deleted: '0' },
  });
  if (findCategory.length !== value.length) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Category']]),
    });
  }
  return resSuccess();
};

export const languageOptionValidation = async (option: ILanguageOption) => {
  const { type, value } = option;
  const findLanguage = await Language.findAll({
    where: { id: { [Op.in]: value } },
  });

  if (findLanguage.length !== value.length) {
    return resNotFound({
      message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'Language']]),
    });
  }

  return resSuccess();
};

export const validateUserInfoOption = async (
  userInfoOptions: TUserInformationOption,
  appUserId: number | null
) => {
  let fieldToUpdate = {};
  let addressFields;
  let validate = resSuccess();
  for (const option of userInfoOptions) {
    switch (option.type) {
      // 727 Alternate Mobile Verification
      // case USER_INFO_TYPE.Alternate:
      //   fieldToUpdate = {
      //     ...fieldToUpdate,
      //     alternate_phone: option.value.alternate_phone,
      //     relation_id: option.value.relation_id,
      //   };
      //   validate = await alternatOptionValidation(option);

      //   let userAlternateMobileNumber;
      //   if (appUserId) {
      //     userAlternateMobileNumber = await UserInformation.findOne({
      //       where: { app_user_id: appUserId },
      //     });
      //   }

      //   if (
      //     option.value?.is_alternate &&
      //     userAlternateMobileNumber?.dataValues.alternate_phone !== option.value?.alternate_phone
      //   )
      //     await sendAndUpdateOTP(appUserId, option.value.alternate_phone);
      //   break;

      // 721 remove address alternate mobile
      // case USER_INFO_TYPE.Address:
      //   addressFields = option.value;
      //   validate = await addressOptionValidation(option, appUserId);
      //   break;

      case USER_INFO_TYPE.Gender:
        fieldToUpdate = {
          ...fieldToUpdate,
          gender_id: option.value,
        };
        validate = await genderOptionValidation(option);
        break;
      case USER_INFO_TYPE.HealthQuestionnaire:
        fieldToUpdate = {
          ...fieldToUpdate,
          health_questionnaire: option.value,
        };
        validate = await healthQuestionnaireValidation(option);
        break;
      case USER_INFO_TYPE.Category:
        fieldToUpdate = {
          ...fieldToUpdate,
          interest: option.value,
        };
        validate = await categoryOptionValidation(option);
        break;
      case USER_INFO_TYPE.Languages:
        fieldToUpdate = {
          ...fieldToUpdate,
          languages: option.value,
        };
        validate = await languageOptionValidation(option);
        break;
      case USER_INFO_TYPE.Dob:
        fieldToUpdate = {
          ...fieldToUpdate,
          dob: option.value,
        };
        break;
      case USER_INFO_TYPE.FullName:
        fieldToUpdate = {
          ...fieldToUpdate,
          full_name: option.value,
        };
        break;
      case USER_INFO_TYPE.Email:
        fieldToUpdate = {
          ...fieldToUpdate,
          email: option.value,
        };
        break;
      case USER_INFO_TYPE.BloodGroup:
        fieldToUpdate = {
          ...fieldToUpdate,
          blood_group: option.value,
        };
        break;
      case USER_INFO_TYPE.Profile:
        fieldToUpdate = {
          ...fieldToUpdate,
          profile: option.value,
        };
        break;
      case USER_INFO_TYPE.TrainerInfo:
        fieldToUpdate = {
          ...fieldToUpdate,
          trainerInfo: option.value,
        };
        break;
      default:
        validate = resNotFound({ message: INVALID_USER_INFO_TYPE });
        break;
    }
    if (validate.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validate;
    }
  }
  return resSuccess({ data: { fieldToUpdate, addressFields } });
};

export const saveUserAddress = async (
  addressFields: IAddressOption['value'],
  appUserId: number,
  trn: Transaction,
  userId: number | null
) => {
  const addressPayload = {
    address_label: addressFields.address_label,
    address_line_1: addressFields.address_line_1,
    address_line_2: addressFields.address_line_2,
    city: addressFields.city,
    state_id: addressFields.state_id,
    country_id: addressFields.country_id,
    postcode: addressFields.postcode,
    ...(addressFields.address_line_3
      ? { address_line_3: addressFields.address_line_3 }
      : { address_line_3: undefined }),
    ...(addressFields.latitude && addressFields.longitude
      ? { latitude: addressFields.latitude, longitude: addressFields.longitude }
      : { latitude: undefined, longitude: undefined }),
  };

  const findUserAddress = await Address.findOne({
    where: { app_user_id: userId ? userId : appUserId, deleted: '0' },
  });

  if (findUserAddress) {
    await Address.update(
      {
        ...addressPayload,
        modified_by: appUserId,
        modified_date: getLocalDate(),
      },
      {
        where: { id: findUserAddress.dataValues.id },
        transaction: trn,
      }
    );
  } else {
    await Address.create(
      {
        ...addressPayload,
        app_user_id: userId ? userId : appUserId,
        is_default: '1',
        created_by: appUserId,
        created_date: getLocalDate(),
        deleted: '0',
      },
      {
        transaction: trn,
      }
    );
  }

  // Below code is used to add/update address
  // In forntend as we already write a code without considering the address update functionality.
  // We have to remove it from backed as it is creating multiple address.
  // if (addressFields.id) {
  //   await Address.update(
  //     {
  //       ...addressPayload,
  //       modified_by: appUserId,
  //       modified_date: getLocalDate(),
  //     },
  //     {
  //       where: { id: addressFields.id },
  //       transaction: trn,
  //     }
  //   );
  // } else {
  //   const findUserAddress = await Address.findOne({
  //     where: { app_user_id: userId ? userId : appUserId, deleted: '0' },
  //   });

  //   await Address.create(
  //     {
  //       ...addressPayload,
  //       app_user_id: userId ? userId : appUserId,
  //       is_default: findUserAddress && findUserAddress.dataValues ? '0' : '1',
  //       created_by: appUserId,
  //       created_date: getLocalDate(),
  //       deleted: '0',
  //     },
  //     {
  //       transaction: trn,
  //     }
  //   );
  // }
};

export const saveUserDetails = async (
  fieldToUpdate: ISaveUserDetailsPayload,
  appUserId: number,
  trn: Transaction,
  userId: number | null
) => {
  const userInfoToBeUpdate = await UserInformation.findOne({
    where: { app_user_id: userId ? userId : appUserId },
  });
  if (userInfoToBeUpdate && userInfoToBeUpdate.dataValues) {
    await UserInformation.update(
      {
        ...fieldToUpdate,
        modified_by: appUserId,
        modified_date: getLocalDate(),
      },
      { where: { id: userInfoToBeUpdate.dataValues.id }, transaction: trn }
    );
    return userInfoToBeUpdate.dataValues.id;
  } else {
    const createdUserInfo = await UserInformation.create(
      {
        ...fieldToUpdate,
        app_user_id: userId ? userId : appUserId,
        created_by: appUserId,
        created_date: getLocalDate(),
      },
      { transaction: trn }
    );
  }
};

export const saveUserInformation = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let id;
    if (tokenRes.role_id !== STATIC_ROLE.Customer) {
      if (!req.query.id) {
        return resBadRequest({
          message: prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'id']]),
        });
      }
      id = Number(req.query.id);
      const findUser = await AppUser.findOne({ where: { id, deleted: '0' } });
      if (!(findUser && findUser.dataValues)) {
        return resNotFound({ message: notFoundMessage('User') });
      }
    }

    const validateReqBody = await validateUserInfoOption(req.body, id ? null : tokenRes.id);
    if (validateReqBody.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validateReqBody;
    }

    const { fieldToUpdate } = validateReqBody.data;
    const trn = await dbContext.transaction();
    try {
      // 721 remove address alternate mobile
      // if (addressFields) {
      //   await saveUserAddress(addressFields, tokenRes.id, trn, id ? id : tokenRes.id);
      // }

      await saveUserDetails(fieldToUpdate, tokenRes.id, trn, id ? id : tokenRes.id);

      if (fieldToUpdate.profile) {
        const media = fieldToUpdate.profile;
        const [createdAppMedia, created] = await AppMedia.findOrCreate({
          where: { entity_record_id: tokenRes.id, entity_type: EntityType.Profile },
          defaults: {
            entity_type: EntityType.Profile,
            media_type: media.media_type || '',
            entity_record_id: tokenRes.id,
            media_url: media.media_url || '',
            media_title: media.media_title || '',
            media_description: media.media_description || '',
            created_date: getLocalDate(),
            modified_date: getLocalDate(),
          },
          transaction: trn,
        });

        if (!created) {
          await createdAppMedia.update(
            {
              media_type: media.media_type || '',
              media_url: media.media_url || '',
              media_title: media.media_title || '',
              media_description: media.media_description || '',
              modified_date: getLocalDate(),
            },
            { transaction: trn }
          );
        }
      }

      const userInfoToBeFetched = await UserInformation.findOne({
        where: { app_user_id: tokenRes.id },
        transaction: trn,
      });

      if (
        userInfoToBeFetched &&
        userInfoToBeFetched.dataValues.gender_id !== null &&
        userInfoToBeFetched.dataValues.dob !== null &&
        userInfoToBeFetched.dataValues.languages !== null &&
        // userInfoToBeFetched.dataValues.interest !== null && // 456 free servcie booking attempt
        // userInfoToBeFetched.dataValues.health_questionnaire !== null &&  // 456 free servcie booking attempt
        userInfoToBeFetched.dataValues.full_name !== null &&
        // userInfoToBeFetched.dataValues.alternate_phone !== null &&  // VP-425 alternate phone verification skip
        // userInfoToBeFetched.dataValues.relation_id !== null &&
        userInfoToBeFetched.dataValues.email !== null
      ) {
        await AppUser.update(
          {
            user_status: USER_STATUS.ProfileCompleted,
          },
          { where: { id: userInfoToBeFetched.dataValues.app_user_id }, transaction: trn }
        );
        await trn.commit();

        await sendRegistrationEmail(
          { user_name: userInfoToBeFetched.dataValues.full_name },
          !DEBUG_MODE ? userInfoToBeFetched.dataValues.email : DEBUG_MODE_RECIPIENT
        );
      } else {
        await trn.commit();
      }
    } catch (e) {
      await trn.rollback();
      throw e;
    }

    return resSuccess();
  } catch (e) {
    throw e;
  }
};

export const getUserInformation = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let id;
    if (tokenRes.role_id !== STATIC_ROLE.Customer) {
      if (tokenRes.role_id !== STATIC_ROLE.Customer) {
        if (!req.query.id) {
          return resBadRequest({
            message: prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'id']]),
          });
        }
        id = Number(req.query.id);
      }
    }

    const userInfoToBeFetched = await UserInformation.findOne({
      subQuery: false,
      where: { app_user_id: id ? id : tokenRes.id },
      include: [
        { model: Relation, as: 'relation', attributes: [] },
        { model: GenderIdentity, as: 'GI', attributes: [] },
        {
          model: AppUser,
          attributes: ['username'],
          include: [
            {
              as: 'pp',
              model: AppMedia,
              attributes: [
                'entity_type',
                'entity_record_id',
                'media_type',
                'media_url',
                'media_title',
                'media_description',
              ],
              where: {
                entity_type: EntityType.Profile,
                entity_record_id: { [Op.eq]: Sequelize.col('"user_information"."app_user_id"') },
                deleted: '0',
              },
              required: false,
              subQuery: false,
            },
          ],
        },
      ],
      attributes: [
        'id',
        'full_name',
        'email',
        'alternate_phone',
        'relation_id',
        [Sequelize.literal('relation.relation_title'), 'relation_title'],
        'gender_id',
        [Sequelize.literal('"GI"."gender_title"'), 'gender_title'],
        'dob',
        'languages',
        'interest',
        'blood_group',
        'health_questionnaire',
      ],
    });

    if (!(userInfoToBeFetched && userInfoToBeFetched.dataValues)) {
      return resNotFound();
    }

    const userAddress = await Address.findAll({
      where: { app_user_id: id ? id : tokenRes.id, deleted: '0' },
      include: [
        { model: Country, as: 'country', attributes: [] },
        { model: State, as: 'state', attributes: [] },
      ],
      attributes: [
        'id',
        'address_line_1',
        'address_line_2',
        'address_line_3',
        'city',
        'state_id',
        [Sequelize.literal('state.state_name'), 'state_name'],
        'country_id',
        [Sequelize.literal('country.country_name'), 'country_name'],
        'postcode',
        'is_default',
      ],
    });

    const resUserInfo = {
      ...userInfoToBeFetched.dataValues,
      address: userAddress,
    };

    const encryptRes = await clientEncryptData(
      JSON.stringify(resUserInfo),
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

export const changeDefaultAddress = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { id } = req.body;

    const addressToBeDefault = await Address.findOne({
      where: {
        id: id,
        ...(tokenRes.role_id === STATIC_ROLE.Customer ? { app_user_id: tokenRes.id } : {}),
        deleted: '0',
      },
    });

    if (!(addressToBeDefault && addressToBeDefault.dataValues)) {
      return resNotFound({
        message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'address']]),
      });
    }

    const defaultAddress = await Address.findOne({
      where: {
        app_user_id: addressToBeDefault.dataValues.app_user_id,
        id: { [Op.ne]: addressToBeDefault.dataValues.id },
        is_default: '1',
        deleted: '0',
      },
    });

    const trn = await dbContext.transaction();
    try {
      await Address.update(
        {
          is_default: '1',
          modified_by: tokenRes.id,
          modified_date: getLocalDate(),
        },
        { where: { id: addressToBeDefault.dataValues.id }, transaction: trn }
      );

      if (defaultAddress && defaultAddress.dataValues) {
        await Address.update(
          {
            is_default: '0',
            modified_by: tokenRes.id,
            modified_date: getLocalDate(),
          },
          { where: { id: defaultAddress.dataValues.id }, transaction: trn }
        );
      }

      await trn.commit();
    } catch (e) {
      await trn.rollback();
      throw e;
    }

    return resSuccess({ message: ADDRESS_DEFAULT_SUCCESS });
  } catch (e) {
    throw e;
  }
};

export const deleteAddress = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { id } = req.params;

    const addressToBeDelete = await Address.findOne({
      where: {
        id: id,
        ...(tokenRes.role_id === STATIC_ROLE.Customer ? { app_user_id: tokenRes.id } : {}),
        deleted: '0',
      },
    });

    if (!(addressToBeDelete && addressToBeDelete.dataValues)) {
      return resNotFound({
        message: prepareMessageFromParams(FIELD_NOT_FOUND, [['field', 'address']]),
      });
    }

    if (addressToBeDelete.dataValues.is_default === '1') {
      return resBadRequest({ message: DELETE_DEFAULT_ADDRESS });
    }

    await Address.update(
      { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
      { where: { id: addressToBeDelete.dataValues.id } }
    );

    return resSuccess({ message: ADDRESS_DELETE_SUCCESS });
  } catch (e) {
    throw e;
  }
};

export const saveTrainerInformation = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const validateReqBody = await validateUserInfoOption(req.body, tokenRes.id);
    if (validateReqBody.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validateReqBody;
    }

    const { fieldToUpdate, addressFields } = validateReqBody.data;
    const trn = await dbContext.transaction();
    try {
      if (addressFields) {
        await saveUserAddress(addressFields, tokenRes.id, trn, tokenRes.id);
      }

      await saveUserDetails(fieldToUpdate, tokenRes.id, trn, tokenRes.id);

      if (fieldToUpdate.profile) {
        const media = fieldToUpdate.profile;
        const [createdAppMedia, created] = await AppMedia.findOrCreate({
          where: { entity_record_id: tokenRes.id, entity_type: EntityType.Profile },
          defaults: {
            entity_type: EntityType.Profile,
            media_type: media.media_type || '',
            entity_record_id: tokenRes.id,
            media_url: media.media_url || '',
            media_title: media.media_title || '',
            media_description: media.media_description || '',
            created_date: getLocalDate(),
            modified_date: getLocalDate(),
          },
          transaction: trn,
        });

        if (!created) {
          await createdAppMedia.update(
            {
              media_type: media.media_type || '',
              media_url: media.media_url || '',
              media_title: media.media_title || '',
              media_description: media.media_description || '',
              modified_date: getLocalDate(),
            },
            { transaction: trn }
          );
        }
      }

      const trainerInfoToBeFetched = await TrainerInformation.findOne({
        where: { app_user_id: tokenRes.id },
      });

      if (trainerInfoToBeFetched) {
        await TrainerInformation.update(
          {
            has_own_session_space: fieldToUpdate.trainerInfo.has_own_session_space || null,
            has_space_for_rent: fieldToUpdate.trainerInfo.has_space_for_rent || null,
            is_marketing_partner: fieldToUpdate.trainerInfo.is_marketing_partner || null,
            headline: fieldToUpdate.trainerInfo.headline || null,
            bio: fieldToUpdate.trainerInfo.bio || null,
          },
          { where: { app_user_id: tokenRes.id }, transaction: trn }
        );
      } else {
        await trn.rollback();
        return resNotFound({ message: NOT_FOUND });
      }

      await trn.commit();
    } catch (e) {
      await trn.rollback();
      throw e;
    }

    return resSuccess();
  } catch (e) {
    throw e;
  }
};

export const getTrainerInformation = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let id;
    // if (tokenRes.role_id !== STATIC_ROLE.Customer) {
    //   if (tokenRes.role_id !== STATIC_ROLE.Customer) {
    //     if (!req.query.id) {
    //       return resBadRequest({
    //         message: prepareMessageFromParams(REQUIRED_ERROR_MESSAGE, [['field_name', 'id']]),
    //       });
    //     }
    //     id = Number(req.query.id);
    //   }
    // }

    const userInfoToBeFetched = await UserInformation.findOne({
      subQuery: false,
      where: { app_user_id: tokenRes.id },
      include: [
        { model: Relation, as: 'relation', attributes: [] },
        { model: GenderIdentity, as: 'GI', attributes: [] },
        {
          model: AppUser,
          attributes: ['username'],
          include: [
            {
              as: 'pp',
              model: AppMedia,
              attributes: ['media_type', 'media_url'],
              where: {
                entity_type: EntityType.Profile,
                entity_record_id: { [Op.eq]: Sequelize.col('"user_information"."app_user_id"') },
                deleted: '0',
              },
              required: false,
              subQuery: false,
            },
          ],
        },
        {
          model: AppUser,
          attributes: [],
          include: [
            {
              model: TrainerInformation,
              attributes: [],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'full_name',
        'email',
        'alternate_phone',
        'relation_id',
        [Sequelize.literal('relation.relation_title'), 'relation_title'],
        'gender_id',
        [Sequelize.literal('"GI"."gender_title"'), 'gender_title'],
        'dob',
        'languages',
        'interest',
        'blood_group',
        'health_questionnaire',
        [
          Sequelize.literal('"app_user->trainer_information"."has_own_session_space"'),
          'has_own_session_space',
        ],
        [
          Sequelize.literal('"app_user->trainer_information"."has_space_for_rent"'),
          'has_space_for_rent',
        ],
        [
          Sequelize.literal('"app_user->trainer_information"."is_marketing_partner"'),
          'is_marketing_partner',
        ],
        [Sequelize.literal('"app_user->trainer_information"."headline"'), 'headline'],
        [Sequelize.literal('"app_user->trainer_information"."bio"'), 'bio'],
      ],
    });

    if (!(userInfoToBeFetched && userInfoToBeFetched.dataValues)) {
      return resNotFound();
    }

    const userAddress = await Address.findAll({
      where: { app_user_id: id ? id : tokenRes.id, deleted: '0' },
      include: [
        { model: Country, as: 'country', attributes: [] },
        { model: State, as: 'state', attributes: [] },
      ],
      attributes: [
        'id',
        'address_line_1',
        'address_line_2',
        'address_line_3',
        'city',
        'state_id',
        [Sequelize.literal('state.state_name'), 'state_name'],
        'country_id',
        [Sequelize.literal('country.country_name'), 'country_name'],
        'postcode',
        'is_default',
      ],
    });

    const resUserInfo = {
      ...userInfoToBeFetched.dataValues,
      address: userAddress,
    };

    const encryptRes = await clientEncryptData(
      JSON.stringify(resUserInfo),
      req.headers?.['x-cck']
    );

    if (encryptRes.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return encryptRes;
    }

    return resSuccess({ data: encryptRes.data });
  } catch (e) {
    throw e;
  }
};

export const getTrainerById = async (req: any) => {
  try {
    const TrainerId = req.params.id;

    if (!TrainerId) {
      return resError({
        message: RequireMessage('Trainer Id'),
      });
    }

    const trainerInfoToBeFetched = await TrainerInformation.findOne({
      subQuery: false,
      where: { app_user_id: TrainerId },
      include: [
        {
          model: TrainerPreferredServiecType,
          attributes: [],
          as: 'TPST',
          where: { deleted: '0' },
          required: false,
          include: [
            {
              model: ServiceCategory,
              as: 'SC',
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
            {
              as: 'pp',
              model: AppMedia,
              attributes: [],
            },
          ],
        },
        {
          model: TrainerPreferredLocations,
          attributes: [],
          as: 'TPL',
          required: false,
          where: { deleted: '0', is_default: '1' },
          include: [
            {
              model: City,
              as: 'CT',
              attributes: [],
              include: [
                {
                  model: State,
                  as: 'ST',
                  attributes: [],
                },
              ],
            },
          ],
        },
      ],
      group: [
        'trainer_information.id',
        '"app_user->user_information"."id"',
        '"app_user->pp"."id"',
        '"TPL->CT.id"',
        '"TPL->CT->ST.id"',
      ],
      attributes: [
        'headline',
        'bio',
        [Sequelize.literal('"app_user->user_information"."full_name"'), 'full_name'],
        [
          Sequelize.literal(`(
            SELECT json_agg(language_title)
            FROM languages
            WHERE id IN (
              SELECT CAST(value AS INTEGER)
              FROM json_array_elements_text("app_user->user_information"."languages")
            )
          )`),
          'languages',
        ],
        [Sequelize.literal('"app_user->pp"."media_url"'), 'media_url'],
        [Sequelize.literal('json_agg(distinct "TPST->SC"."category_title")'), 'skill_set'],
        [Sequelize.literal('("TPL->CT"."city_name")'), 'city_name'],
        [Sequelize.literal('("TPL->CT->ST"."state_name")'), 'state_name'],
      ],
    });

    if (!trainerInfoToBeFetched) {
      return resNotFound({ message: NOT_FOUND });
    }

    const encryptRes = await clientEncryptData(
      JSON.stringify(trainerInfoToBeFetched),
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

export const getProfileMenuItems = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    var menuItems = await dbContext.query(
      `select * FROM get_profile_menu_items(${tokenRes.role_id})`,
      {
        type: QueryTypes.SELECT,
      }
    );
    return resSuccess({
      data: menuItems,
    });
  } catch (error) {
    throw error;
  }
};

export const deleteUser = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const loggedInUser = await AppUser.findOne({
      where: {
        id: tokenRes.id,
        deleted: '0',
        role_id: tokenRes.role_id,
        is_active: '1',
      },
    });

    if (!loggedInUser) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    const userProfiles = await AppUser.findAll({
      where: {
        username: loggedInUser.dataValues.username,
        deleted: '0',
      },
    });

    const hasMultipleProfiles: boolean = userProfiles?.length > 1 ? true : false;

    const trn = await dbContext.transaction();
    try {
      if (hasMultipleProfiles) {
        const alternateUser = await AppUser.findOne({
          where: {
            username: loggedInUser.dataValues.username,
            role_id:
              tokenRes.role_id === STATIC_ROLE.Trainer ? STATIC_ROLE.Customer : STATIC_ROLE.Trainer,
            deleted: '0',
          },
          transaction: trn,
        });

        if (!alternateUser) {
          await trn.rollback();
          return resNotFound({ message: notFoundMessage('alternate User') });
        }

        const userId =
          loggedInUser.dataValues.role_id === STATIC_ROLE.Customer
            ? loggedInUser.dataValues.id
            : alternateUser.dataValues.id;

        const trainerId =
          loggedInUser.dataValues.role_id === STATIC_ROLE.Customer
            ? alternateUser.dataValues.id
            : loggedInUser.dataValues.id;

        const sessionEndDateStr = `("sessions"."schedule_date" + 
          (CASE WHEN "service->interval_unit_types".unit_config_value='H' THEN  service.service_duration * INTERVAL '0 days'
            WHEN "service->interval_unit_types".unit_config_value='D' THEN  (service.service_duration - 1) * INTERVAL '1 days'
            WHEN "service->interval_unit_types".unit_config_value='W' THEN  ((service.service_duration * 7) - 1) * INTERVAL '1 days'
            WHEN "service->interval_unit_types".unit_config_value='M' THEN  ((service.service_duration * 30) - 1) * INTERVAL '1 days'
          end))::DATE`;

        const sessionEndDateLiteral = Sequelize.literal(sessionEndDateStr);

        const sessions = await Session.findAll({
          include: {
            model: Service,
            as: 'service',
            attributes: [],
            include: [
              {
                model: IntervalUnitTypes,
                attributes: [],
                as: 'interval_unit_types',
              },
            ],
          },
          where: {
            trainer_id: trainerId,
            [Op.and]: [Sequelize.where(sessionEndDateLiteral, { [Op.gte]: getLocalDate() })],
          },
          transaction: trn,
        });

        if (sessions.length > 0) {
          await trn.rollback();
          return resError({ message: CAN_NOT_DELETE_ACCOUNT });
        }

        await UserInformation.update(
          { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
          {
            where: {
              app_user_id: { [Op.in]: [userId, trainerId] },
            },
            transaction: trn,
          }
        );

        await TrainerInformation.update(
          { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
          {
            where: {
              app_user_id: trainerId,
            },
            transaction: trn,
          }
        );

        await AppUser.update(
          {
            deleted: '1',
            modified_date: getLocalDate(),
            modified_by: tokenRes.id,
          },
          {
            where: {
              id: { [Op.in]: [userId, trainerId] },
            },
          }
        );

        if (loggedInUser.dataValues.role_id === STATIC_ROLE.Trainer) {
          await UserApplicationAccessState.update(
            {
              role_id: STATIC_ROLE.Customer,
              last_accessed_at: getLocalDate(),
            },
            { where: { user_name: loggedInUser.dataValues.username }, transaction: trn }
          );
        }

        await trn.commit();

        return resSuccess();
      }

      const trainerApplications = await TrainerApplication.findAll({
        where: {
          user_id: tokenRes.id,
        },
      });

      if (trainerApplications && trainerApplications.length > 0) {
        const updateApplications = trainerApplications.map(async (application) => {
          if (
            ![
              APPLICATION_STATUS.Approved,
              APPLICATION_STATUS.PartialApproved,
              APPLICATION_STATUS.Rejected,
            ].includes(application.dataValues.application_status)
          ) {
            await TrainerApplication.update(
              {
                application_status: APPLICATION_STATUS.Archive,
                modified_date: getLocalDate(),
                modified_by: tokenRes.id,
              },
              {
                where: {
                  id: application.id,
                },
                transaction: trn,
              }
            );

            await ApplicationReviewLogs.create(
              {
                application_id: application.dataValues.id,
                review_date: getLocalDate(),
                review_status: APPLICATION_STATUS.Archive,
                review_comment: USER_DELETE_THEIR_ACCOUNT,
                reviewed_by: tokenRes.id,
              },
              { transaction: trn }
            );
          }
        });

        await Promise.all(updateApplications);
      }

      await UserInformation.update(
        { deleted: '1', modified_by: tokenRes.id, modified_date: getLocalDate() },
        {
          where: {
            id: tokenRes.id,
          },
          transaction: trn,
        }
      );

      await AppUser.update(
        {
          deleted: '1',
          modified_date: getLocalDate(),
          modified_by: tokenRes.id,
        },
        {
          where: {
            id: tokenRes.id,
          },
          transaction: trn,
        }
      );

      await trn.commit();

      return resSuccess();
    } catch (e) {
      await trn.rollback();
      throw e;
    }
  } catch (error) {
    throw error;
  }
};

export const getGeocode = async (req: Request) => {
  try {
    const { address } = req.body;

    const res = await axios.get(
      `${GEO_CODING_API_ENDPOINT}address=${encodeURIComponent(address)}&key=${GEOCODING_API_KEY}`
    );

    if (res && res.data && res.data.status.toUpperCase() === 'OK') {
      return resSuccess({ data: res.data.results[0].geometry.location });
    } else {
      return resError({
        message: INVALID_ADDRES_ZIPCODE,
      });
    }
  } catch (e) {
    throw e;
  }
};

export const getLocation = async (req: Request) => {
  try {
    const { latitude, longitude } = req.body;

    const res = await axios.get(
      `${GEO_CODING_API_ENDPOINT}latlng=${latitude},${longitude}&key=${GEOCODING_API_KEY}`
    );

    if (res && res.data && res.data.results[0]) {
      return resSuccess({ data: res.data.results[0] });
    }
  } catch (e) {
    throw e;
  }
};

export const sendAlternateOTP = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { alternate_phone } = req.body;

    const appUser = await AppUser.findOne({
      where: {
        id: tokenRes.id,
        deleted: '0',
        is_active: '1',
      },
    });

    if (!appUser) {
      return resNotFound({ message: notFoundMessage('User') });
    }

    await sendAndUpdateOTP(tokenRes.id, alternate_phone);
    return resSuccess();
  } catch (e) {
    throw e;
  }
};
