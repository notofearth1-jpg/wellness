import City from '../model/cite.model';
import { resSuccess } from '../utils/shared-functions';

export const GetAllCities = async (req: any) => {
  try {
    const findCites = await City.findAll();
    return resSuccess({
      data: findCites,
    });
  } catch (e) {
    throw e;
  }
};
