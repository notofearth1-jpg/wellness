export type TUserType = 1;

export type TResponse = (payload?: {
  code?: number;
  status?: string;
  message?: string;
  data?: any;
}) => {
  code: number;
  status: string;
  message: string;
  data: any;
};

type SuccessResponse = {
  code?: number;
  status?: string;
  message?: string;
  data?: any;
};

export type ExtendedSuccessResponse = SuccessResponse & { otp?: string };

export type TDateDifferenceIn = 'MN' | 'H' | 'D' | 'MM';
