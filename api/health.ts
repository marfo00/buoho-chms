import { applySecurityHeaders, GenericReq, GenericRes, getAuthStorageMode } from './_lib/authCore.js';

export default function handler(_req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  return res.status(200).json({
    status: 'ok',
    service: 'buoho-district-chms',
    authStorage: getAuthStorageMode(),
  });
}
