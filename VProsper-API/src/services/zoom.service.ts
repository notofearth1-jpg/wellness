import { Request, Response } from 'express';
import { ZOOM_MEETING_API_KEY, ZOOM_MEETING_SECRET_KEY } from '../config/env.var';
import { getLocalDate, resSuccess } from '../utils/shared-functions';
import { KJUR } from 'jsrsasign';
import { zoomSignatureLogs } from '../helpers/log.hepler';

export const generateZoomSignature = async (req: Request, res: Response) => {
  const zoomSignatureLogPayload = {
    start_time: getLocalDate(),
    end_time: getLocalDate(),
    payload: {},
    response: '',
  };

  try {
    const { meetingNumber, role, exprirationSeconds } = req.body;

    const iat = Math.floor(Date.now() / 1000) - 30;
    const exp = exprirationSeconds ? iat + exprirationSeconds : iat + 60 * 60 * 2;
    const oHeader = { alg: 'HS256', typ: 'JWT' };

    const oPayload = {
      apiKey: ZOOM_MEETING_API_KEY,
      sdkKey: ZOOM_MEETING_API_KEY,
      mn: meetingNumber,
      role,
      iat,
      exp,
      tokenExp: exp,
    };

    zoomSignatureLogPayload.payload = { meetingNumber, role, iat, exp, exprirationSeconds };

    const sHeader = JSON.stringify(oHeader);
    const sPayload = JSON.stringify(oPayload);
    const sdkJWT = KJUR.jws.JWS.sign('HS256', sHeader, sPayload, ZOOM_MEETING_SECRET_KEY);

    zoomSignatureLogPayload.response = sdkJWT;

    return resSuccess({
      data: sdkJWT,
    });
  } catch (e: any) {
    if (e?.response?.data?.error) {
      zoomSignatureLogPayload.response = e?.response?.data;
    } else {
      zoomSignatureLogPayload.response = e;
    }

    throw e;
  } finally {
    zoomSignatureLogPayload.end_time = getLocalDate();
    zoomSignatureLogs(zoomSignatureLogPayload);
  }
};
