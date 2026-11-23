import envConstant from '../../../constant/env.constant.mjs';
import { createTransport } from '../../../utils/SendMail.js';
import StudentConst from '../Student/Student.constant.mjs';
import StudentUtils from '../Student/Student.utils.mjs';
import StatusConstant from './Status.constant.mjs';
import status from './Status.model.mjs';
import StatusUtils from './Status.utils.mjs';

class Status_Service {
  Update_Status = async ({ uniqueId, message, applicationStatus }) => {
    try {
      let Find_Student = await StudentUtils.FindByStudentId(uniqueId);

      if (!Find_Student) {
        throw new Error(StudentConst.STUDENT_NOT_FOUND);
      }

      const updatedStatus = await status.findOneAndUpdate(
        { student_id: Find_Student._id.toString() },
        {
          $set: {
            message: message,
            applicationStatus: applicationStatus,
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );

      if (!updatedStatus) {
        throw new Error(StatusConstant.STATUS_NOT_UPDATED);
      }

      Find_Student.isAdmitted = applicationStatus === 'Approved';
      await Find_Student.save();

      return updatedStatus;
    } catch (error) {
      throw new Error(error.message);
    }
  };

  createStatus = async function (Student_Id) {
    try {
      let create_new_Application_Status = await status.create({
        student_id: Student_Id,
      });

      if (!create_new_Application_Status) {
        throw new Error('Failed to Create Status');
      }

      return create_new_Application_Status;
    } catch (error) {
      throw new Error(error.message || 'Failed to Create Status');
    }
  };

  sendReviewMail = async ({ recipientEmail, studentName }) => {
    try {
      let emailTemplate = await StatusUtils.Status_Template({
        studentName: studentName,
        studentEmail: recipientEmail,
      });

      if (!emailTemplate) {
        throw new Error('Email template not found');
      }

      return await createTransport().sendMail({
        from: `"Eduvanta Admissions" <${envConstant.GMAIL_User}>`,
        to: recipientEmail,
        subject: 'Admission approved | Eduvanta',
        text: `Hello ${studentName}, your admission has been approved. Sign in using ${recipientEmail} and use Forgot password to set your password. https://ednora-web.vercel.app/login`,
        html: emailTemplate,
      });
    } catch (error) {
      throw Error(error.message);
    }
  };
}

export default new Status_Service();
