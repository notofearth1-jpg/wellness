import { Request } from 'express';
import { QueryTypes } from 'sequelize';
import dbContext from '../config/dbContext';
import { jwtTokenRes } from '../helpers/jwt.helper';
import { REPORT_ID, STATIC_ROLE } from '../utils/app-enumeration';
import { resBadRequest, resSuccess, resUnauthorizedAccess } from '../utils/shared-functions';
import { INVALID_REPORT_ID } from '../utils/app-messages';
import { TRAINER_REPORT_LIST } from '../utils/app-constants';

export const getReport = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { report_id } = req.query;
    let trainerId = null;
    if (tokenRes.role_id !== STATIC_ROLE.SuperAdmin) {
      if (tokenRes.role_id !== STATIC_ROLE.Trainer) {
        return resUnauthorizedAccess();
      }
      if (!TRAINER_REPORT_LIST.includes(Number(report_id))) {
        return resBadRequest({ message: INVALID_REPORT_ID });
      }
      trainerId = tokenRes.id;
    }

    let reportResponse;

    switch (Number(report_id)) {
      case REPORT_ID.TotalRevenue:
        reportResponse = (
          await dbContext.query(`SELECT * FROM get_revenue_report(${trainerId})`, {
            type: QueryTypes.SELECT,
          })
        )[0];
        break;
      case REPORT_ID.MonthlyServiceRevenue:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_service_monthly_revenue_report(${trainerId})`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.MonthlySubscriptionRevenue:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_suscription_monthly_revenue_report()`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.TotalSession:
        reportResponse = (
          await dbContext.query(`SELECT * FROM get_session_report(${trainerId})`, {
            type: QueryTypes.SELECT,
          })
        )[0];
        break;
      case REPORT_ID.VisitorsImpression:
        reportResponse = await dbContext.query(`SELECT * FROM get_visitor_impression_report()`, {
          type: QueryTypes.SELECT,
        });
        break;
      case REPORT_ID.TopServices:
        reportResponse = await dbContext.query(`SELECT * FROM get_top_services_report()`, {
          type: QueryTypes.SELECT,
        });
        break;
      case REPORT_ID.ServiceCategoryWiseSession:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_service_category_by_sessions(${trainerId})`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.TrainerRating:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_trainer_rating_report(${trainerId})`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.CityWiseBookingVsRevenue:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_city_wise_booking_vs_revenue_report()`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.MonthlyUserEngagement:
        reportResponse = await dbContext.query(
          `SELECT * FROM get_monthly_user_engagement_report()`,
          {
            type: QueryTypes.SELECT,
          }
        );
        break;
      case REPORT_ID.CustomerSatisfaction:
        reportResponse = await dbContext.query(`SELECT * FROM get_customer_satisfaction_report()`, {
          type: QueryTypes.SELECT,
        });
        break;
      case REPORT_ID.TopTrainer:
        reportResponse = await dbContext.query(`SELECT * FROM get_top_trainer_report()`, {
          type: QueryTypes.SELECT,
        });
        break;
      default:
        return resBadRequest({ message: INVALID_REPORT_ID });
    }

    return resSuccess({ data: reportResponse });
  } catch (e) {
    throw e;
  }
};
