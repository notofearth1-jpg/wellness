import { resError, resSuccess } from '../utils/shared-functions';
import { INTERNAL_SERVER_ERROR } from '../utils/app-messages';
import HelpCategory from '../model/help-category';

export const getAllHelpCategory = async (req: any) => {
  try {
    const findHelpCategory = await HelpCategory.findAll({
      attributes: ['id', 'category_title', 'display_sequence'],

      where: {
        is_active: '1',
        deleted: '0',
      },
    });

    return resSuccess({
      data: { item: findHelpCategory },
    });
  } catch (e) {
    throw e;
  }
};
