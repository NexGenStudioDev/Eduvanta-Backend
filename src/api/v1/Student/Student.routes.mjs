import { Router } from 'express';
import StudentController from './Student.controller.mjs';
import AuthMiddleware from '../../../middleware/Auth.middleware.mjs';

const router = Router();

router.get(
  '/v1/Student/FindByCourseAndSemester',
  AuthMiddleware.Admin,
  StudentController.FindByCourseAndSemester
);

router.get(
  '/v1/Student/FindByUniqueId',
  StudentController.FindStudentIdByUniqueId
);
router.get(
  '/v1/Student/Admin/FindByUniqueId',
  AuthMiddleware.Admin,
  StudentController.FindAdminStudentByUniqueId
);
router.get(
  '/v1/Student/validate/:uniqueId',
  StudentController.validateUniqueId
);

// Academic Promotion Endpoints
router.post('/v1/Student/promote', AuthMiddleware.Admin, StudentController.promoteStudent);
router.put('/v1/Student/promote', AuthMiddleware.Admin, StudentController.promoteStudent);
router.post('/v1/Student/:uniqueId/promote', AuthMiddleware.Admin, StudentController.promoteStudent);
router.put('/v1/Student/:uniqueId/promote', AuthMiddleware.Admin, StudentController.promoteStudent);

// Academic Demotion / Standing Endpoints
router.post('/v1/Student/demote', AuthMiddleware.Admin, StudentController.demoteStudent);
router.put('/v1/Student/demote', AuthMiddleware.Admin, StudentController.demoteStudent);
router.post('/v1/Student/:uniqueId/demote', AuthMiddleware.Admin, StudentController.demoteStudent);
router.put('/v1/Student/:uniqueId/demote', AuthMiddleware.Admin, StudentController.demoteStudent);

// Student Notification Dispatch (RabbitMQ + Nodemailer)
router.post('/v1/Student/send-notification', AuthMiddleware.Admin, StudentController.sendNotification);
router.post('/v1/Student/notification', AuthMiddleware.Admin, StudentController.sendNotification);

export { router as StudentRouter };
