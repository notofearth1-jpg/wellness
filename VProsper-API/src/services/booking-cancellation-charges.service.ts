import { Request } from 'express';
import { getLocalDate, resError, resNotFound, resSuccess } from '../utils/shared-functions';
import { Op, Sequelize } from 'sequelize';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  activeInactiveMessage,
  createMessage,
  deleteMessage,
  failDeleteMessage,
  failUpdatedMessage,
  notFoundMessage,
  restoredMessage,
  updateMessage,
} from '../utils/app-messages';
import BookingCancellationCharges, {
  BookingCancellationChargesExtended,
} from '../model/booking-cancellation-charges.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Service from '../model/service.model';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import { STATIC_ROLE } from '../utils/app-enumeration';

export const createBookingCancellationCharges = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { service_id, cancellation_cutoff_hours, cancellation_refund_percentage, is_active } =
      req.body;

    const createBookingCancellationCharges = await BookingCancellationCharges.create({
      service_id: service_id || null,
      cancellation_cutoff_hours: cancellation_cutoff_hours || '',
      cancellation_refund_percentage: cancellation_refund_percentage || '',
      is_active: is_active,
      created_date: getLocalDate(),
      created_by: tokenRes.id,
    });

    return resSuccess({
      message: createMessage('Booking Cancellation Charges'),
      data: createBookingCancellationCharges,
    });
  } catch (error) {
    throw error;
  }
};

export const getAllBookingCancellationCharges = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    let { perPageRows, currentPage, is_active, orderBy, sortBy, sId } = req.query;
    const { query, sd } = req.query;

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

    const totalItems = await (<any>BookingCancellationCharges.count({
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        {
          ...(sId ? { service_id: sId } : {}),
        },
      ],
    }));

    data.totalItems = Number(totalItems);

    const findBookingCancellationCharges = await BookingCancellationCharges.findAll({
      include: [
        {
          model: AppUser,
          as: 'CB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: AppUser,
          as: 'MB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
          ],
        },
        {
          model: Service, // Assuming the model name is Service
          as: 'service',
          attributes: ['service_title'],
        },
      ],
      attributes: [
        'id',
        'service_id',
        'cancellation_cutoff_hours',
        'cancellation_refund_percentage',
        'is_active',
        'deleted',
        'created_date',
        'modified_date',
        [Sequelize.literal(`"service"."service_title"`), 'service_title'],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
      ],
      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: [
        tokenRes?.role_id === STATIC_ROLE.SuperAdmin && sd && sd.toLowerCase() === 'true'
          ? {}
          : {
              deleted: {
                [Op.eq]: '0',
              },
            },
        {
          ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
        },
        {
          ...(sId ? { service_id: sId } : {}),
        },
      ],
    });

    const formattedBookingCancellationCharges: BookingCancellationChargesExtended[] =
      findBookingCancellationCharges.map((booking) => {
        const formattedBooking = booking.toJSON() as BookingCancellationChargesExtended;
        formattedBooking.service_title = booking.service ? booking.service.service_title : null;
        delete formattedBooking.service;
        return formattedBooking;
      });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));
    return resSuccess({
      data: { pagination: data, item: formattedBookingCancellationCharges },
    });
  } catch (e) {
    throw e;
  }
};

export const getBookingCancellationChargesById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const bookingCancellationId = req.params.id; // Assuming 'id' is the parameter in the request

    const findbookingCancellation = await BookingCancellationCharges.findOne({
      where: {
        id: {
          [Op.eq]: bookingCancellationId,
        },
        deleted: {
          [Op.eq]: '0',
        },
        ...(tokenRes.role_id !== STATIC_ROLE.SuperAdmin ? { is_active: { [Op.eq]: '1' } } : {}),
      },
    });

    if (!findbookingCancellation) {
      return resNotFound({ message: notFoundMessage('Booking Cancellation Charges') });
    }

    return resSuccess({
      data: findbookingCancellation,
    });
  } catch (e) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const updateBookingCancellationCharges = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const id = req.params.id; // Extract id from request parameters
    const { service_id, cancellation_cutoff_hours, cancellation_refund_percentage, is_active } =
      req.body;

    if (!id) {
      return resError({
        message: RequireMessage('Booking cancellation charges Id'),
      });
    }

    // Find the booking cancellation charges record to update
    const bookingCancellationCharges = await BookingCancellationCharges.findByPk(id);

    if (!bookingCancellationCharges) {
      return resError({
        message: notFoundMessage('Booking cancellation charges'),
      });
    }

    // Update the service BookingCancellationCharges
    const [update] = await BookingCancellationCharges.update(
      {
        service_id: service_id || bookingCancellationCharges.service_id,
        is_active: is_active || bookingCancellationCharges.is_active,
        cancellation_cutoff_hours:
          cancellation_cutoff_hours || bookingCancellationCharges.cancellation_cutoff_hours,
        cancellation_refund_percentage:
          cancellation_refund_percentage ||
          bookingCancellationCharges.cancellation_refund_percentage,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: id,
        },
      }
    );

    if (update === 1) {
      // If at least one row was affected (updated), return success
      const updatedBookingCancellationCharges = await BookingCancellationCharges.findByPk(id);
      return resSuccess({
        message: updateMessage('Booking cancellation charges'),
        data: updatedBookingCancellationCharges,
      });
    } else {
      return resError({
        message: failUpdatedMessage('Booking cancellation charges'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteBookingCancellationCharges = async (req: Request) => {
  try {
    const BookingCancellationChargesId = req.params.id;

    // Ensure BookingCancellationChargesId is provided in the request params
    if (!BookingCancellationChargesId) {
      return resError({
        message: RequireMessage('Booking Cancellation Charges Id'),
      });
    }

    // Check if the service BookingCancellationCharges exists
    const existingBookingCancellationCharges = await BookingCancellationCharges.findByPk(
      BookingCancellationChargesId
    );

    if (!existingBookingCancellationCharges) {
      return resError({
        message: notFoundMessage('Booking Cancellation Charges'),
      });
    }

    // Soft delete the service BookingCancellationCharges by setting the deleted flag
    const update = await BookingCancellationCharges.update(
      {
        deleted: existingBookingCancellationCharges.deleted === '1' ? '0' : '1',
        modified_date: getLocalDate(),
      },
      {
        where: {
          id: BookingCancellationChargesId,
        },
      }
    );

    if (update[0] === 1) {
      // If at least one row was affected (updated), return success
      return resSuccess({
        message:
          existingBookingCancellationCharges.deleted === '1'
            ? restoredMessage(`Booking Cancellation Charge`)
            : deleteMessage('Booking Cancellation Charge'),
      });
    } else {
      // If no rows were affected, return an error
      return resError({
        message: failDeleteMessage('Booking Cancellation Charges'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const activeBookingCancellationCharges = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const findBookingCancellationCharges = await BookingCancellationCharges.findOne({
      where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
    });

    if (!findBookingCancellationCharges) {
      return resNotFound({ message: NOT_FOUND });
    }

    const { is_active } = req.body;
    const activeBookingCancellationCharges = {
      modified_by: tokenRes.id,
      modified_date: getLocalDate(),
      is_active: is_active,
    };
    const ActBookingCancellationCharges = await BookingCancellationCharges.update(
      activeBookingCancellationCharges,
      {
        where: { id: req.params.id, deleted: { [Op.eq]: '0' } },
      }
    );
    return resSuccess({
      data: ActBookingCancellationCharges,
      message: activeInactiveMessage('Cancellation Charge', req.body.is_active === '1'),
    });
  } catch (error) {
    throw error;
  }
};
