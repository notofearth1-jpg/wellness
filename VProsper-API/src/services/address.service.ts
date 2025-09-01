import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  createMessage,
  failUpdatedMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Address from '../model/address.model';
import { addressOptionValidation } from './profile.service';
import { IAddressOption } from '../data/interfaces/profile.interface';
import { USER_INFO_TYPE } from '../utils/app-enumeration';
import State from '../model/state.model';
import Country from '../model/country.model';

export const createAddress = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const {
      address_line_1,
      address_line_2,
      address_line_3,
      city,
      state_id,
      country_id,
      postcode,
      address_label,
      latitude,
      longitude,
    } = req.body;

    const addressOption: IAddressOption = {
      type: USER_INFO_TYPE.Address,
      value: {
        address_label,
        address_line_1,
        address_line_2,
        address_line_3,
        city,
        state_id,
        country_id,
        postcode,
        latitude,
        longitude,
      },
    };

    // Validate the address option
    const validationResponse = await addressOptionValidation(
      addressOption,
      tokenRes ? tokenRes.id : null
    );

    if (validationResponse.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validationResponse;
    }

    const whereClause = [
      {
        deleted: {
          [Op.eq]: '0',
        },
        app_user_id: {
          [Op.eq]: tokenRes.id,
        },
        is_default: {
          [Op.eq]: '1',
        },
      },
    ];

    const findAddress = await Address.findOne({
      where: whereClause,
    });

    const createAddress = await Address.create({
      address_line_1: address_line_1,
      address_line_2: address_line_2,
      address_line_3: address_line_3,
      city: city,
      state_id: state_id,
      country_id: country_id,
      address_label: address_label,
      postcode: postcode,
      latitude: latitude,
      longitude: longitude,
      created_date: getLocalDate(),
      created_by: tokenRes.id,
      app_user_id: tokenRes.id,
      deleted: '0',
      is_default: findAddress ? '0' : '1',
    });

    return resSuccess({
      message: createMessage('Address'),
      data: createAddress,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllAddress = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const whereClause = [
      {
        deleted: {
          [Op.eq]: '0',
        },
        app_user_id: {
          [Op.eq]: tokenRes.id,
        },
      },
    ];

    const findAddress = await Address.findAll({
      where: whereClause,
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
        'postcode',
        'address_label',
        [Sequelize.literal('state.state_name'), 'state_name'],
        [Sequelize.literal('country.country_name'), 'country_name'],
        'is_default',
      ],
      order: [['id', 'DESC']],
    });

    return resSuccess({
      data: findAddress,
    });
  } catch (e) {
    throw e;
  }
};

export const getAllAddressById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const addressId = req.params.id;

    const whereClause = [
      {
        id: {
          [Op.eq]: addressId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        app_user_id: {
          [Op.eq]: tokenRes.id,
        },
      },
    ];

    const findAddress = await Address.findOne({
      where: whereClause,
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
        'postcode',
        'address_label',
        'state_id',
        [Sequelize.literal('state.state_name'), 'state_name'],
        [Sequelize.literal('country.country_name'), 'country_name'],
        'is_default',
      ],
    });

    if (!findAddress) {
      return resNotFound({
        message: notFoundMessage('Address'),
      });
    }

    return resSuccess({
      data: findAddress,
    });
  } catch (e) {
    throw e;
  }
};

export const getDefaultAddress = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const whereClause = [
      {
        deleted: {
          [Op.eq]: '0',
        },
        app_user_id: {
          [Op.eq]: tokenRes.id,
        },
        is_default: {
          [Op.eq]: '1',
        },
      },
    ];

    const findAddress = await Address.findOne({
      where: whereClause,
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
        'postcode',
        'address_label',
        'state_id',
        [Sequelize.literal('state.state_name'), 'state_name'],
        [Sequelize.literal('country.country_name'), 'country_name'],
        'is_default',
      ],
    });

    return resSuccess({
      data: findAddress,
    });
  } catch (e) {
    throw e;
  }
};

export const updateUserAddress = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const addressId = req.params.id;

    const {
      address_line_1,
      address_line_2,
      address_line_3,
      city,
      state_id,
      country_id,
      postcode,
      address_label,
      latitude,
      longitude,
    } = req.body;

    const addressOption: IAddressOption = {
      type: USER_INFO_TYPE.Address,
      value: {
        address_label,
        address_line_1,
        address_line_2,
        address_line_3,
        city,
        state_id,
        country_id,
        postcode,
        latitude,
        longitude,
      },
    };

    const validationResponse = await addressOptionValidation(
      addressOption,
      tokenRes ? tokenRes.id : null
    );

    if (validationResponse.code !== DEFAULT_STATUS_CODE_SUCCESS) {
      return validationResponse;
    }

    const existingAddress = await Address.findOne({
      where: { id: addressId, app_user_id: tokenRes.id, deleted: '0' },
    });

    if (!existingAddress) {
      return resNotFound({
        message: notFoundMessage('Address'),
      });
    }

    const [rowsaffected] = await Address.update(
      {
        address_line_1: address_line_1 || existingAddress.address_line_1,
        address_line_2: address_line_2 || existingAddress.address_line_2,
        address_line_3: address_line_3,
        address_label: address_label || existingAddress.address_label,
        city: city || existingAddress.city,
        state_id: state_id || existingAddress.state_id,
        country_id: country_id || existingAddress.country_id,
        postcode: postcode || existingAddress.postcode,
        latitude: latitude || existingAddress.latitude,
        longitude: longitude || existingAddress.longitude,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: addressId,
        },
      }
    );

    if (rowsaffected === 1) {
      return resSuccess({
        message: updateMessage('Address'),
      });
    } else {
      return resError({
        message: failUpdatedMessage('Address'),
      });
    }
  } catch (error) {
    throw error;
  }
};
