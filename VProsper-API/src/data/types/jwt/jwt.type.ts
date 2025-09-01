interface ICreateUserJWTPayload {
  data: any;
  tokenExpiryHours: number;
  refreshTokenExpiryHours: number;
}

export type ICreateUserJWT = (payload: ICreateUserJWTPayload) => {
  token: string;
  refreshToken: string;
};
