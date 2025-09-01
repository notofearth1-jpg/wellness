import { USER_INFO_TYPE } from '../../utils/app-enumeration';

export interface IAlternateOption {
  type: USER_INFO_TYPE.Alternate;
  value: { alternate_phone: string; relation_id: number; is_alternate?: boolean };
}

export interface IAddressOption {
  type: USER_INFO_TYPE.Address;
  value: {
    id?: number;
    address_label: string;
    address_line_1: string;
    address_line_2: string;
    address_line_3?: string;
    city: string;
    state_id: number;
    country_id: number;
    postcode: string;
    latitude: number;
    longitude: number;
  };
}

export interface IGenderOption {
  type: USER_INFO_TYPE.Gender;
  value: number;
}

export interface IHealthQuestionnaireOption {
  type: USER_INFO_TYPE.HealthQuestionnaire;
  value: { question_id: number; answer: string }[];
}

export interface ICategoryOption {
  type: USER_INFO_TYPE.Category;
  value: number[];
}

export interface ILanguageOption {
  type: USER_INFO_TYPE.Languages;
  value: number[];
}

export interface IDobOption {
  type: USER_INFO_TYPE.Dob;
  value: string;
}

export interface IFullNameOption {
  type: USER_INFO_TYPE.FullName;
  value: string;
}

export interface IEmailOption {
  type: USER_INFO_TYPE.Email;
  value: string;
}

export interface IBloodGroupOption {
  type: USER_INFO_TYPE.BloodGroup;
  value: string;
}

export interface IProfileOption {
  type: USER_INFO_TYPE.Profile;
  value: string;
}

export interface ITrainerInfo {
  type: USER_INFO_TYPE.TrainerInfo;
  value: string;
}

export type TUserInformationOption = TUserInformationSingleOption[];

export type TUserInformationSingleOption =
  | IAlternateOption
  | IAddressOption
  | IGenderOption
  | IHealthQuestionnaireOption
  | ICategoryOption
  | ILanguageOption
  | IDobOption
  | IFullNameOption
  | IEmailOption
  | IBloodGroupOption
  | IProfileOption
  | ITrainerInfo;

export interface ISaveUserDetailsPayload {
  full_name: string;
  alternate_phone: string;
  relation_id: number;
  email: string;
  gender_id: number;
  dob: string;
  languages: number[];
  interest: number[];
  blood_group: string;
  health_questionnaire: IHealthQuestionnaireOption['value'];
}
