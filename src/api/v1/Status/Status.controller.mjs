import crypto from 'crypto';
import StatusCodeConstant from '../../../constant/StatusCode.constant.mjs';
import SendResponse from '../../../utils/SendResponse.mjs';
import StatusConstant from './Status.constant.mjs';
import StatusUtils from './Status.utils.mjs';
import StudentUtils from '../Student/Student.utils.mjs';
import StatusService from './Status.service.mjs';
import AuthService from '../Auth/Auth.service.mjs';
import { Update_Status_Validation } from './status.validator.mjs';
import StudentConstant from '../Student/Student.constant.mjs';
import Update_Status_template from '../../../template/email/update.template.js';
import AuthenticationSchema from '../Auth/Auth.model.mjs';

class Status_Controller {
  Find_Student_Status = async (req, res) => {
    try {
      let { uniqueId } = req.params;

      let find_Status = await StatusUtils.FIND_STATUS_BY_STUDENT_ID(uniqueId);

      if (!find_Status) {
        throw new Error(StatusConstant.STATUS_NOT_FOUND);
      }

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        StatusConstant.STATUS_FOUND,
        find_Status
      );
    } catch (error) {
      console.log('error', error);
      SendResponse.error(res, StatusCodeConstant.BAD_REQUEST, error.message);
    }
  };

  send_StatusTest_Email = async (req, res) => {
    try {
      let { recipientEmail, studentName } = req.body;

      await StatusService.sendReviewMail({
        recipientEmail: recipientEmail,
        studentName: studentName,
      });

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        `Send Status Testing Email ${recipientEmail}`
      );
    } catch (error) {
      console.error('Error sending email:', error);
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message
      );
    }
  };

  Update_Student_Status_Controller = async (req, res) => {
    try {
      let { uniqueId } = req.params;
      let { message, applicationStatus } = req.body;

      let find_Student = await StudentUtils.FindByStudentId(uniqueId);

      if (!find_Student) {
        throw new Error(StudentConstant.STUDENT_NOT_FOUND);
      }

      let validate = Update_Status_Validation.validate({
        message,
        applicationStatus,
      });

      if (validate.error) {
        return SendResponse.error(
          res,
          StatusCodeConstant.BAD_REQUEST,
          validate.error.message
        );
      }

      let Updated_Student_Status = await StatusService.Update_Status({
        uniqueId: uniqueId,
        message: message,
        applicationStatus: applicationStatus,
      });

      const studentEmailValue = find_Student.student?.email;
      const recipientEmail = (
        Array.isArray(studentEmailValue) ? studentEmailValue[0] : studentEmailValue
      )?.trim().toLowerCase();

      if (applicationStatus === 'Approved') {
        if (recipientEmail) {
          // Approval is idempotent: an existing student login must not make
          // the application status update fail or have its password reset.
          try {
            const existingAccount = await AuthenticationSchema.findOne({
              email: recipientEmail,
            });
            if (!existingAccount) {
              await AuthService.CreateUser({
                name: `${find_Student.student.firstName} ${find_Student.student.lastName}`,
                email: recipientEmail,
                picture: find_Student.student.avtar,
                role: 'student',
                password: `Eduvanta@${crypto.randomBytes(10).toString('hex')}`,
              });
            }
          } catch (accountError) {
            // A concurrent approval may create the account after the lookup.
            // The unique email index protects it; status approval remains valid.
            if (accountError.code !== 11000 && accountError.status !== 409) {
              console.warn(
                '[Status] Admission approved, but student account setup failed:',
                accountError.message
              );
            }
          }
        }

        // Do not email credentials; the student sets their password through OTP reset.
        if (recipientEmail) {
          try {
            await StatusService.sendReviewMail({
              recipientEmail,
              studentName: find_Student.student.firstName,
            });
          } catch (emailError) {
            console.warn('[Status] Admission approved, but approval email failed:', emailError.message);
          }
        }
      } else {
        if (recipientEmail) {
          try {
            await Update_Status_template({
              firstName: find_Student.student.firstName,
              lastName: find_Student.student.lastName,
              uniqueId,
              message: `${applicationStatus}: ${message}`,
              email: recipientEmail,
            });
          } catch (emailError) {
            console.warn('[Status] Status updated, but notification email failed:', emailError.message);
          }
        }
      }

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        StudentConstant.STATUS_UPDATED,
        Updated_Student_Status
      );
    } catch (error) {
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message
      );
    }
  };
}

export default new Status_Controller();
