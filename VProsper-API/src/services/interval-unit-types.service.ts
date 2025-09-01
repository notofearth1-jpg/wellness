import { Op } from 'sequelize';
import IntervalUnitTypes from '../model/interval-unit-types.model';
import { resSuccess } from '../utils/shared-functions';

export const getAllIntervalUnitTypes = async (req: any) => {
  try {
    const findIntervalUnitTypes = await IntervalUnitTypes.findAll({
      attributes: ['id', 'unit_type_text', 'is_active', 'deleted', 'created_date', 'modified_date'],
      where: {
        deleted: {
          [Op.eq]: '0',
        },
        is_active: {
          [Op.eq]: '1',
        },
      },
    });
    return resSuccess({
      data: findIntervalUnitTypes,
    });
  } catch (e) {
    throw e;
  }
};
