import { Request } from 'express';
import {
  getLocalDate,
  resBadRequest,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import Relation from '../model/relation.model';
import { Op, QueryTypes, Sequelize, WhereOptions } from 'sequelize';
import Table from '../model/information-schema/table.model';
import { IDDLFilter } from '../data/interfaces/common.interface';
import Column from '../model/information-schema/column.model';
import {
  DATA_COLUMN_NOT_FOUND,
  DDL_CUSTOMIZATION_NOT_APPLICABLE,
  ENTITY_NOT_FOUND,
  FILTER_FIELD_COLUMN_NOT_FOUND,
  INVALID_IS_ACTIVE_FILTER_VALUE,
  SORT_COLUMN_NOT_FOUND,
} from '../utils/app-messages';
import Country from '../model/country.model';
import State from '../model/state.model';
import GenderIdentity from '../model/gender-identity.model';
import Questionnaire from '../model/questionnaire.model';
import Interest from '../model/interest.model';
import Language from '../model/language.model';
import ServiceCategory from '../model/service-category.model';
import City from '../model/cite.model';
import { saveServerLogs } from '../helpers/log.hepler';
import Service from '../model/service.model';
import HelpCategory from '../model/help-category';
import dbContext from '../config/dbContext';
import { jwtTokenRes } from '../helpers/jwt.helper';
import BlogCategory from '../model/blogs-category.model';
import BloodGroup from '../model/blood-group.model';
import ServiceSubcategory from '../model/service-subcategory.model';

// CUSTOMIZED_ENTITY
// Key: Exact name of the table
// Value: Model instance
const AUTHORIZED_CUSTOMIZED_ENTITY = {
  service_category: ServiceCategory,
  services: Service,
  help_category: HelpCategory,
  blog_category: BlogCategory,
  service_sub_category: ServiceSubcategory,
};

const PUBLIC_CUSTOMIZED_ENTITY = {
  relations: Relation,
  countries: Country,
  states: State,
  gender_identity: GenderIdentity,
  questionnaire: Questionnaire,
  interest: Interest,
  languages: Language,
  cities: City,
  blood_groups: BloodGroup,
};

const CUSTOMIZED_ENTITY = { ...PUBLIC_CUSTOMIZED_ENTITY, ...AUTHORIZED_CUSTOMIZED_ENTITY };

export const getDDList = async (req: Request) => {
  try {
    const { entity, data_value, display_value, filters, required_ids, sort, order } = req.body;

    if (!CUSTOMIZED_ENTITY.hasOwnProperty(entity)) {
      return resNotFound({ message: DDL_CUSTOMIZATION_NOT_APPLICABLE });
    }

    if (req.url === '/pddl') {
      if (!PUBLIC_CUSTOMIZED_ENTITY.hasOwnProperty(entity)) {
        return resUnauthorizedAccess();
      }
    }
    const CustomModel = CUSTOMIZED_ENTITY[entity as keyof typeof CUSTOMIZED_ENTITY];
    if (!CustomModel) {
      return resNotFound({ message: DDL_CUSTOMIZATION_NOT_APPLICABLE });
    }

    const tableName = await Table.findOne({
      where: { table_schema: 'public', table_name: entity },
    });

    if (!tableName) {
      return resNotFound({ message: ENTITY_NOT_FOUND });
    }

    const existingTableColumns = await Column.findAll({
      where: {
        table_schema: 'public',
        table_name: entity,
      },
      attributes: ['column_name'],
    });

    const existingTableColumnList = existingTableColumns.map((item) => item.column_name);
    if (
      !existingTableColumnList.includes(data_value) ||
      !existingTableColumnList.includes(display_value)
    ) {
      return resNotFound({
        message: DATA_COLUMN_NOT_FOUND,
      });
    }

    if (sort && !existingTableColumnList.includes(sort)) {
      return resNotFound({
        message: SORT_COLUMN_NOT_FOUND,
      });
    }

    let where: WhereOptions = [];
    if (filters) {
      for (const options of filters) {
        if (!existingTableColumnList.includes(options.field)) {
          return resNotFound({
            message: FILTER_FIELD_COLUMN_NOT_FOUND,
          });
        }
      }

      where = [
        ...where,
        ...filters.map((option: IDDLFilter) => {
          if (!['deleted', 'is_active'].includes(option.field)) {
            if (option.condition) {
              return {
                [option.field]: {
                  [Op[option.condition]]: option.value,
                },
              };
            } else if (option.multi_value)
              return { [option.field]: { [Op.in]: option.value.toString().split('|') } };
            else return { [option.field]: option.value };
          } else return {};
        }),
      ];
    }

    if (existingTableColumnList.includes('deleted')) {
      where.push({ deleted: '0' });
    }

    if (existingTableColumnList.includes('is_active')) {
      const findIsActiveFilter = filters
        ? filters.find((option: IDDLFilter) => option.field === 'is_active')
        : undefined;
      if (findIsActiveFilter) {
        if (typeof findIsActiveFilter.value !== 'string') {
          return resBadRequest({
            message: INVALID_IS_ACTIVE_FILTER_VALUE,
          });
        }
        if (findIsActiveFilter.value.includes('|')) {
          where.push({
            is_active: { [Op.in]: findIsActiveFilter.value.split('|') },
          });
        } else {
          where.push({ is_active: findIsActiveFilter.value });
        }
      } else {
        where.push({ is_active: '1' });
      }
    }

    const data = await (CustomModel as any).findAll({
      where: {
        [Op.or]: [
          ...[required_ids ? [{ id: { [Op.in]: required_ids } }] : []],
          { [Op.and]: where },
          !required_ids && where.length === 0 ? Sequelize.literal('1 = 1') : {},
        ],
      },
      ...(sort ? { order: [[sort, order ? order : 'DESC']] } : {}),
      attributes: [
        [Sequelize.literal(data_value), 'data_value'],
        [Sequelize.literal(display_value), 'display_value'],
      ],
    });

    return resSuccess({ data: data });
  } catch (e) {
    throw e;
  }
};

export const logFrontEndError = async (req: Request) => {
  const requestTime = getLocalDate();

  saveServerLogs({
    requestTime,
    url: req.originalUrl,
    action: 'front-end',
    body: req.body,
  });
};

export const searchAppContent = async (req: Request) => {
  try {
    const q = req.query.q as string;

    const tokenRes = jwtTokenRes(req.headers.authorization);
    const appContent = await dbContext.query(
      `select * FROM search_content('${sanitizeSearchText(q)}',${
        tokenRes?.id > 0 ? tokenRes.id : 0
      })`,
      {
        type: QueryTypes.SELECT,
      }
    );
    return resSuccess({
      data: appContent,
    });
  } catch (error) {
    throw error;
  }
};
