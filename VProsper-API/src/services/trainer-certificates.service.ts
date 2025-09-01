import { Request } from 'express';
import {
  clientDecryptData,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
} from '../utils/shared-functions';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
  RequireMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failDeleteMessage,
  notFoundMessage,
  updateMessage,
} from '../utils/app-messages';
import { jwtTokenRes } from '../helpers/jwt.helper';
import TrainerCertificates from '../model/trainer-certificates.model';
import TrainerInformation from '../model/trainer-information.model';
import dbContext from '../config/dbContext';
import AppMedia, { EntityType } from '../model/app-media.model';
import ServiceCategory from '../model/service-category.model';
import { Op, Sequelize } from 'sequelize';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';
import { ENTITY_TYPE_LABEL_FOR_MEDIA } from '../utils/app-enumeration';

export const createTrainerCertificate = async (req: Request) => {
  const trn = await dbContext.transaction();
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    const { cert_type, exp_month, exp_year, certificate, is_active } = req.body;

    const existingTrainer = await TrainerInformation.findOne({
      where: {
        app_user_id: tokenRes.id,
        deleted: '0',
      },
    });

    if (!existingTrainer) {
      await trn.rollback();
      return resNotFound({ message: notFoundMessage('Trainer') });
    }

    const existingCertificateType = await ServiceCategory.findOne({
      where: {
        id: cert_type,
        is_available_for_certificate: '1',
        is_active: '1',
        deleted: '0',
      },
    });

    if (!existingCertificateType) {
      await trn.rollback();
      return resNotFound({ message: notFoundMessage('Certificate Type') });
    }

    const existingCertificate = await TrainerCertificates.findOne({
      where: {
        trainer_id: existingTrainer.dataValues.id,
        cert_type: cert_type,
        user_id: tokenRes.id,
        exp_month: exp_month,
        exp_year: exp_year,
        deleted: '0',
      },
    });

    if (existingCertificate) {
      await trn.rollback();
      return resError({
        message: duplicateMessage('Trainer Certificate'),
      });
    }

    const createCertificate = await TrainerCertificates.create(
      {
        trainer_id: existingTrainer.dataValues.id,
        user_id: tokenRes.id,
        cert_type: cert_type,
        exp_month: exp_month,
        cert_image_url: certificate.media_url,
        exp_year: exp_year,
        created_by: tokenRes.id,
        is_active: is_active,
        deleted: '0',
        created_date: getLocalDate(),
      },
      { transaction: trn }
    );

    const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
      ENTITY_TYPE_LABEL_FOR_MEDIA.Certificates,
      createCertificate.dataValues.id,
      certificate.media_url,
      false
    );

    const createdMedia = await AppMedia.create(
      {
        entity_type: EntityType.Certificates,
        media_type: certificate.media_type || '',
        entity_record_id: createCertificate.dataValues.id,
        media_url: newMediaUrl,
        media_title: certificate.media_title || '',
        media_description: certificate.media_description || '',
        created_date: getLocalDate(),
      },
      { transaction: trn }
    );

    await trn.commit();

    return resSuccess({
      message: createMessage('Trainer Certificate'),
      data: { ...createCertificate.dataValues, createdMedia },
    });
  } catch (error) {
    await trn.rollback();
    throw error;
  }
};

export const getAllTrainerCertificates = async (req: any, feed: boolean = false) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const { t } = req.query;
    let trainerId;

    if (feed && !t) {
      return resBadRequest();
    }

    if (t) {
      trainerId = await clientDecryptData(t, req.headers?.['x-cck']);

      if (trainerId.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return trainerId;
      }
    }

    const findTrainerCertificates = await TrainerCertificates.findAll({
      where: {
        user_id: trainerId ? trainerId.data : tokenRes.id,
        deleted: '0',
      },
      include: [
        {
          model: AppMedia,
          attributes: ['media_url'],
          required: false,
          where: {
            entity_type: EntityType.Certificates,
            entity_record_id: { [Op.eq]: Sequelize.col('"trainer_certificates"."id"') },
            deleted: '0',
          },
        },
        {
          model: ServiceCategory,
          as: 'SC',
          attributes: [],
        },
      ],
      attributes: [
        'id',
        'trainer_id',
        'user_id',
        'cert_type',
        'exp_month',
        'exp_year',
        'cert_image_url',
        [Sequelize.literal(`"SC"."category_title"`), 'category_title'],
      ],
    });

    return resSuccess({
      data: findTrainerCertificates,
    });
  } catch (error) {
    throw error;
  }
};

export const getTrainerCertificateById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const certificateId = req.params.id;

    const findTrainerCertificates = await TrainerCertificates.findOne({
      where: { user_id: tokenRes.id, deleted: '0', id: certificateId },
      include: [
        {
          model: AppMedia,
          attributes: ['media_url'],
          required: false,
          where: {
            entity_type: EntityType.Certificates,
            entity_record_id: { [Op.eq]: Sequelize.col('"trainer_certificates"."id"') },
            deleted: '0',
          },
        },
      ],
    });

    if (!findTrainerCertificates) {
      return resNotFound({ message: notFoundMessage('Trainer Certificate') });
    }

    return resSuccess({
      data: findTrainerCertificates,
    });
  } catch (error) {
    throw error;
  }
};

export const updateTrainerCertificate = async (req: Request) => {
  const tokenRes = jwtTokenRes(req.headers.authorization);

  const trn = await dbContext.transaction();
  try {
    const cert_id = req.params.id;
    const { cert_type, exp_month, exp_year, certificate, is_active } = req.body;

    const existingCertificate = await TrainerCertificates.findOne({
      where: {
        id: cert_id,
        deleted: '0',
        user_id: tokenRes.id,
      },
      transaction: trn,
    });

    if (!existingCertificate) {
      await trn.rollback();
      return resNotFound({ message: notFoundMessage('Trainer Certificate') });
    }

    // Update the certificate
    await existingCertificate.update(
      {
        cert_type: cert_type || existingCertificate.cert_type,
        exp_month: exp_month || existingCertificate.exp_month,
        exp_year: exp_year || existingCertificate.exp_year,
        cert_image_url: certificate.media_url || existingCertificate.cert_image_url,
        is_active: is_active || existingCertificate.is_active,
        modified_date: getLocalDate(),
      },
      { transaction: trn }
    );

    await AppMedia.destroy({
      where: {
        entity_record_id: cert_id,
        entity_type: EntityType.Certificates,
      },
      transaction: trn,
    });

    // Create new media if necessary
    if (certificate) {
      await AppMedia.create(
        {
          entity_type: EntityType.Certificates,
          entity_record_id: cert_id as unknown as number,
          media_type: certificate.media_type || '',
          media_url: certificate.media_url || '',
          media_title: certificate.media_title || '',
          media_description: certificate.media_description || '',
          created_date: getLocalDate(),
          modified_date: getLocalDate(),
        },
        { transaction: trn }
      );
    }

    await trn.commit();

    return resSuccess({
      message: updateMessage('Trainer Certificate'),
      data: existingCertificate,
    });
  } catch (error) {
    await trn.rollback();
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteTrainerCertificates = async (req: Request) => {
  const trn = await dbContext.transaction();
  try {
    const TrainerCertificatesId = req.params.id;
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (!TrainerCertificatesId) {
      await trn.rollback();
      return resError({
        message: RequireMessage('Trainer Certificates Id'),
      });
    }

    const existingTrainerCertificates = await TrainerCertificates.findOne({
      where: {
        id: TrainerCertificatesId,
        user_id: tokenRes.id,
        deleted: '0',
      },
      transaction: trn,
    });

    if (!existingTrainerCertificates) {
      await trn.rollback();
      return resError({
        message: notFoundMessage('Trainer Certificates'),
      });
    }

    // Delete associated AppMedia records
    await AppMedia.destroy({
      where: {
        entity_record_id: TrainerCertificatesId,
        entity_type: EntityType.Certificates,
      },
      transaction: trn,
    });

    const update = await TrainerCertificates.update(
      {
        deleted: '1',
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: TrainerCertificatesId,
        },
        transaction: trn,
      }
    );

    if (update[0] === 1) {
      await trn.commit();

      return resSuccess({
        message: deleteMessage('Trainer Certificates'),
      });
    } else {
      await trn.rollback();
      return resError({
        message: failDeleteMessage('Trainer Certificates'),
      });
    }
  } catch (error) {
    await trn.rollback();
    throw error;
  }
};
