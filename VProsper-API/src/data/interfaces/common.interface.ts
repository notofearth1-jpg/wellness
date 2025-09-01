import { Op } from 'sequelize';

export interface IDDLFilter {
  field: string;
  value: string | number;
  case_sensitive?: boolean;
  multi_value?: boolean;
  condition: keyof typeof Op;
}

export interface IAddCertificatePayload {
  type: number;
  exp_month: number;
  exp_year: number;
  certificate_image_url: string;
}

export interface ISlotDayConfiguration {
  day: string;
  slot: string[];
}

interface ITraineScheduleBody {
  service_id: number;
  from_date: string | null;
  to_date: string | null;
  day_slot_configuration: ISlotDayConfiguration[];
  is_available: '1' | '0';
}

export interface IAddTraineScheduleBody extends ITraineScheduleBody {}

export interface IUpdateTraineScheduleBody extends Omit<ITraineScheduleBody, 'service_id'> {}
