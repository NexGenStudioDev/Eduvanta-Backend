import { Router } from 'express';
import AuthMiddleware from '../../../middleware/Auth.middleware.mjs';
import SendResponse from '../../../utils/SendResponse.mjs';
import StatusCodeConstant from '../../../constant/StatusCode.constant.mjs';
import DashboardService from './Dashboard.service.mjs';

const router = Router();

router.get('/v1/dashboard/stats', AuthMiddleware.Admin, async (req, res) => {
  try {
    const stats = await DashboardService.getSummaryStats();
    return SendResponse.success(
      res,
      StatusCodeConstant.OK,
      'Dashboard statistics fetched successfully',
      stats
    );
  } catch (error) {
    return SendResponse.error(
      res,
      StatusCodeConstant.INTERNAL_SERVER_ERROR,
      error.message || 'Failed to fetch dashboard statistics'
    );
  }
});

export { router as DashBoard_Routes };
