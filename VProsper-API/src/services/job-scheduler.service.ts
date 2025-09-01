import { RequestHandler } from 'express';
import {
  assignTrainerToBookings,
  handleReservedSlotPaymentTimeLimit,
  runtimeTrainerAssignmentToBookings,
} from './booking.service';
import {
  eventReminderNotification,
  meetingLinkExpiryReminder,
  packageExpriryReminderNotification,
  sessionReminderNotification,
  sessionReminderNotificationForTrainer,
} from './push-notifications.service';
import { saveInternalErrorLogs } from '../helpers/log.hepler';
import { jobMonitorcEmail } from './email-notification.service';
import AppUser from '../model/app-user.model';
import { sendEmailOnLowSmsBalance } from './system-configurations.service';

const cron = require('node-cron');

export const assignTrainerToBookingJob = cron.schedule(
  '0 30 * * * * ',
  async () => {
    try {
      console.log('Assign trainer to booking process!');
      await assignTrainerToBookings();
    } catch (e) {
      console.log('Error assignTrainerToBookingJob', e);
      await getAdminEmail('assignTrainerToBookingJob', JSON.stringify(e));
    }
  },
  { schedule: false }
);

export const runtimeAssignTrainerToBookingJob = cron.schedule(
  '0 */5 * * * * ',
  async () => {
    try {
      console.log('Assign trainer to queue booking process!');
      await runtimeTrainerAssignmentToBookings();
    } catch (e) {
      console.log('Error runtimeAssignTrainerToBookingJob', e);
      await getAdminEmail('runtimeAssignTrainerToBookingJob', JSON.stringify(e));
    }
  },
  { schedule: false }
);

export const packageExpriryReminderNotificationJob = cron.schedule(
  '0 9 * * *',
  async () => {
    try {
      console.log('notification send succesfully!');
      await packageExpriryReminderNotification();
    } catch (e) {
      saveInternalErrorLogs({ error: e, fn: 'packageExpriryReminderNotificationJob' });
      await getAdminEmail('packageExpriryReminderNotificationJob', JSON.stringify(e));
    }
  },
  { scheduled: true }
);

export const eventAndSessionReminderNotificationJob = cron.schedule(
  '0 * * * *',
  async () => {
    try {
      await eventReminderNotification();
      await sessionReminderNotification();
      await sessionReminderNotificationForTrainer();
    } catch (e) {
      saveInternalErrorLogs({ error: e, fn: 'eventAndSessionReminderNotificationJob' });
      await getAdminEmail('eventAndSessionReminderNotificationJob', JSON.stringify(e));
    }
  },
  { scheduled: true }
);

export const smsLowBalanceReminderJob = cron.schedule(
  '0 * * * *',
  async () => {
    try {
      await sendEmailOnLowSmsBalance();
    } catch (e) {
      saveInternalErrorLogs({ error: e, fn: 'smsLowBalanceReminderJob' });
      await getAdminEmail('smsLowBalanceReminderJob', JSON.stringify(e));
    }
  },
  { scheduled: true }
);

const getAdminEmail = async (job_title: string, e: string) => {
  const findAdminEmail = await AppUser.findOne({
    where: { role_id: 1 },
  });
  if (findAdminEmail?.dataValues.username)
    await jobMonitorcEmail(
      { job_title: job_title, error: JSON.stringify(e) },
      findAdminEmail?.dataValues.username
    );
};

export const handleReservedSlotPaymentTimeLimitJob = cron.schedule(
  '0 */5 * * * *',
  async () => {
    try {
      await handleReservedSlotPaymentTimeLimit();
    } catch (e) {
      saveInternalErrorLogs({ error: e, fn: 'handleReservedSlotPaymentTimeLimitJob' });
    }
  },
  { scheduled: true }
);

export const meetingLinkExpiryReminderReminderJob = cron.schedule(
  '0 12 * * *',
  async () => {
    try {
      await meetingLinkExpiryReminder();
    } catch (e) {
      saveInternalErrorLogs({ error: e, fn: 'meetingLinkExpiryReminderReminderJob' });
      await getAdminEmail('meetingLinkExpiryReminderReminderJob', JSON.stringify(e));
    }
  },
  { scheduled: true }
);

export const startJobScheduler = () => {
  assignTrainerToBookingJob.stop();
  // assignTrainerToBookingJob.start();
  runtimeAssignTrainerToBookingJob.stop();
  // runtimeAssignTrainerToBookingJob.start();
  packageExpriryReminderNotificationJob.stop();
  packageExpriryReminderNotificationJob.start();
  eventAndSessionReminderNotificationJob.stop();
  eventAndSessionReminderNotificationJob.start();
  smsLowBalanceReminderJob.stop();
  smsLowBalanceReminderJob.start();
  handleReservedSlotPaymentTimeLimitJob.stop();
  handleReservedSlotPaymentTimeLimitJob.start();
  meetingLinkExpiryReminderReminderJob.stop();
  meetingLinkExpiryReminderReminderJob.start();
};
