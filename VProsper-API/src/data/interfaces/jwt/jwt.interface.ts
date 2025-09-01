export interface ITokenExpiredTime {
  tokenTime: string | number;
  refreshTokenTime: string | number;
}

export interface IJWTTokenRes {
  id: number;
  role_id: number;
}
