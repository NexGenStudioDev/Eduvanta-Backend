import StatusCodeConstant from '../../../constant/StatusCode.constant.mjs';
import crypto from 'crypto';
import SendResponse from '../../../utils/SendResponse.mjs';
import StudentConstant from '../Student/Student.constant.mjs';
import { Payment_Constant } from './fee.constant.mjs';
import feeService from './fee.service.mjs';
import feeUtils from './fee.utils.mjs';
import { UpdateFee_Validator } from './fee.validator.mjs';
import cf from '../../../utils/cashfree.mjs';
import Fee from './fee.model.mjs';
import Admission from '../Admission/Admission.model.mjs';
import Course from '../Course/course.model.mjs';
import EmailService from '../Email/Email.service.mjs';

const FeeController = {
  // ✅ Get student fee info by unique ID
  Get_Fee_Info: async (req, res) => {
    try {
      const uniqueId = req.query.uniqueId;
      if (!uniqueId) throw new Error(Payment_Constant.UNIQE_ID_NOT_FOUND);

      const Student_Info_Doc = await feeUtils.Find_Fee_By_StudentId(uniqueId);
      if (!Student_Info_Doc) {
        return SendResponse.error(
          res,
          StatusCodeConstant.NOT_FOUND,
          StudentConstant.STUDENT_NOT_FOUND
        );
      }

      const Student_Info =
        typeof Student_Info_Doc.toObject === 'function'
          ? Student_Info_Doc.toObject()
          : { ...Student_Info_Doc };

      if (!Student_Info.course && Student_Info.course_Id) {
        const courseDoc = await Course.findById(Student_Info.course_Id)
          .select('courseName')
          .lean();
        if (courseDoc?.courseName) {
          Student_Info.course = courseDoc.courseName;
        }
      }

      const transactions = await Fee.find({ uniqueId })
        .sort({ paymentDate: -1 })
        .lean();

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.FETCH_PAYMENT_INFO_SUCCESS,
        { Student_Info, transactions }
      );
    } catch (error) {
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || Payment_Constant.FAILED_TO_FETCH_PAYMENT_INFO
      );
    }
  },

  // ✅ Create order only once
  pay_Online: async (req, res) => {
    try {
      const { order_amount, uniqueId, PaymentType } = req.body;

      if (!uniqueId || !PaymentType) {
        throw new Error(
          'Please provide a student ID and payment type.'
        );
      }

      const amount = Number(order_amount);
      if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(amount * 100)) {
        throw new Error('Payment amount must be a valid positive INR amount.');
      }

      const admission = await Admission.findOne({ uniqueId }).select(
        'uniqueId student.firstName student.lastName student.email student.contactNumber fee course_Id'
      );
      const fee = admission?.fee;
      if (!fee) throw new Error('Student fee details not found.');
      const totalFee = Number(fee.course_Fee) || 0;
      const alreadyPaid = Number(fee.amount_paid) || 0;
      const due = Number.isFinite(Number(fee.amount_due))
        ? Number(fee.amount_due)
        : Math.max(0, totalFee - alreadyPaid);
      if (due <= 0 || amount > due) {
        throw new Error('Payment amount exceeds the current outstanding balance.');
      }

      const email = Array.isArray(admission.student?.email)
        ? admission.student.email[0]
        : admission.student?.email;
      const phone = String(admission.student?.contactNumber || '');
      if (!email || !phone) throw new Error('Student contact details are incomplete.');

      const order_id = 'ORDER_' + crypto.randomBytes(8).toString('hex');

      const orderRequest = {
        order_id,
        order_amount: amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: String(admission._id),
          customer_name: `${admission.student?.firstName || ''} ${admission.student?.lastName || ''}`.trim(),
          customer_phone: phone,
          customer_email: email,
        },
        metadata: {
          uniqueId,
          discount: 0,
          paymentType: PaymentType,
        },
      };

      const response = await cf.PGCreateOrder(orderRequest);
      const cfData = response?.data;
      if (!cfData?.order_id) throw new Error('Failed to create payment order.');

      // uniqueId,
      // studentId,
      // amountPaid,
      // totalFee,
      // dueFee,
      // PaymentType,
      // paymentMethod,
      // PaymentId,
      // status,

      await feeService.createFee({
        uniqueId,
        studentId: admission._id,
        amountPaid: amount,
        totalFee,
        dueFee: due - amount,
        PaymentType,
        PaymentId: cfData.order_id,
        status: 'Pending',
        paymentMethod: 'N/A',
      });

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.ORDER_CREATED_SUCCESSFULLY,
        {
          payment_session_id: cfData.payment_session_id,
          order_id: cfData.order_id,
          order_status: 'Pending',
          payment_method: 'N/A',
        }
      );
    } catch (error) {
      console.error(
        'Cashfree order creation error:',
        error?.response?.data || error.message
      );
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error?.response?.data?.message || 'Failed to create payment order.'
      );
    }
  },

  // ✅ Get student info by student ID
  get_fee_InfoByStudents: async (req, res) => {
    try {
      const { uniqueId } = req.query;
      if (!uniqueId) throw new Error(Payment_Constant.UNIQE_ID_NOT_FOUND);

      const studentInfo = await Admission.findOne({ uniqueId }).select(
        'uniqueId student.firstName student.lastName fee course_Id semester'
      );
      if (!studentInfo) throw new Error(StudentConstant.STUDENT_NOT_FOUND);
      const course = studentInfo.course_Id
        ? await Course.findById(studentInfo.course_Id)
            .select('courseName courseDuration courseDescription')
            .lean()
        : null;
      const Student_Info = {
        uniqueId: studentInfo.uniqueId,
        student: {
          firstName: studentInfo.student?.firstName,
          lastName: studentInfo.student?.lastName,
        },
        fee: studentInfo.fee,
        course,
        semester: studentInfo.semester,
      };

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        StudentConstant.STUDENT_FOUND,
        Student_Info
      );
    } catch (error) {
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || Payment_Constant.FAILED_TO_FETCH_PAYMENT_INFO
      );
    }
  },

  get_StudentFee_Types: async (req, res) => {
    try {
      const feeTypes = await feeService.get_Student_FeeAmountAnd_FeeType(
        String('68a20d09d1250cf589498b85')
      );
      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.FETCH_FEE_TYPES_SUCCESS,
        feeTypes
      );
    } catch (error) {
      console.error('Error in get_StudentFee_Types:', error);
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message || Payment_Constant.FAILED_TO_FETCH_FEE_TYPES
      );
    }
  },

  // ✅ Get student's bill info by payment ID
  get_StudentBillByPaymentId: async (req, res) => {
    try {
      const PaymentId = req.query.paymentId;
      if (!PaymentId) throw new Error('Please provide Payment ID');

      const getBillInfo =
        await feeService.get_StudentBillByPaymentId(PaymentId);

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.FETCH_PAYMENT_INFO,
        getBillInfo
      );
    } catch (error) {
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || Payment_Constant.FAILED_TO_FETCH_PAYMENT_INFO
      );
    }
  },

  // ✅ Get earnings in a date range
  get_Earnings: async (req, res) => {
    try {
      let { startDate, endDate } = req.query;
      if (!startDate) throw new Error(Payment_Constant.MISSING_QUERY_PARAMS);

      if (!endDate) endDate = startDate;

      if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) startDate += 'T00:00:00.000Z';
      if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) endDate += 'T23:59:59.999Z';

      const earnings = await feeUtils.Get_Earnings_By_Date_Range({
        startDate,
        endDate,
      });

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.EARNINGS_FETCHED_SUCCESSFULLY,
        earnings
      );
    } catch (error) {
      console.error('Error in get_Earnings:', error.message);
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || Payment_Constant.FAILED_TO_FETCH_EARNINGS
      );
    }
  },

  // ✅ Update student fee manually
  Update_Fee: async (req, res) => {
    try {
      const { uniqueId, paymentMethod, Paid_amount, PaymentType } = req.body;

      const { fee, _id } = await feeUtils.TOTAL_FEE_PAID_BY_UNIQUE_ID(uniqueId);
      if (!fee || !_id) throw new Error(StudentConstant.STUDENT_NOT_FOUND);

      const { error } = UpdateFee_Validator.validate({
        uniqueId,
        Student_id: String(_id),
        paymentMethod,
        Paid_amount,
        PaymentType,
        totalFee: fee.course_Fee,
      });

      if (error) throw new Error(error.details[0].message);

      const Update_Fee = await feeService.Update_Student_fee({
        totalFee: fee.course_Fee,
        ...req.body,
      });

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        Payment_Constant.PAYMENT_PAID,
        Update_Fee
      );
    } catch (error) {
      console.error('Error in Update_Fee:', error.message);
      SendResponse.error(res, StatusCodeConstant.BAD_REQUEST, error.message);
    }
  },

  // ✅ Verify payment and update fee status
  verify_Online_Payment: async (req, res) => {
    try {
      const { order_id } = req.query;
      if (!order_id) throw new Error('Order ID is required for verification.');

      const existingFee = await Fee.findOne({ PaymentId: order_id });
      if (!existingFee) throw new Error('Fee record not found.');

      if (existingFee.status === 'Completed') {
        throw new Error('Payment has already been verified and completed.');
      }

      const response = await cf.PGFetchOrder(order_id);
      const data = response?.data;

      const cfOrderStatus = data?.order_status || 'UNKNOWN';

      let paymentStatus = 'Pending';
      if (cfOrderStatus === 'PAID') {
        paymentStatus = 'Completed';
      } else if (['FAILED', 'CANCELLED', 'ACTIVE'].includes(cfOrderStatus)) {
        paymentStatus = 'Failed';
        throw new Error('Payment failed or cancelled.');
      }

      let updatedFee = null;
      let { uniqueId } = existingFee;

      const foundStudent = await Admission.findOne({ uniqueId });

      if (!foundStudent) {
        throw new Error('Student not found');
      }

      const currentPaid = Number(foundStudent?.fee?.amount_paid) || 0;
      const totalFee = Number(foundStudent?.fee?.course_Fee) || 0;
      const currentDue = Number.isFinite(Number(foundStudent?.fee?.amount_due))
        ? Number(foundStudent.fee.amount_due)
        : Math.max(0, totalFee - currentPaid);
      const paidAmount = Number(existingFee.amountPaid);
      if (
        !Number.isFinite(paidAmount) ||
        paidAmount <= 0 ||
        paidAmount > currentDue ||
        Number(data?.order_amount) !== paidAmount
      ) {
        throw new Error('Payment amount does not match the outstanding balance.');
      }

      // Update Admission record if payment is successful
      if (paymentStatus === 'Completed') {
        updatedFee = await Fee.findOneAndUpdate(
          { PaymentId: order_id },
          {
            status: paymentStatus,
            paymentMethod: 'Online Transfer',
            amountPaid: paidAmount,
            dueFee: currentDue - paidAmount,
            totalFee,
          },
          { new: true }
        );

        if (!updatedFee) throw new Error('Failed to update fee status.');

        const { uniqueId } = updatedFee;

        await Admission.findOneAndUpdate(
          { uniqueId },
          {
            $set: {
              'fee.amount_paid': currentPaid + paidAmount,
              'fee.amount_due': currentDue - paidAmount,
            },
          },
          { new: true, runValidators: true }
        );

        const studentEmail = Array.isArray(foundStudent.student?.email)
          ? foundStudent.student.email[0]
          : foundStudent.student?.email;
        if (studentEmail) {
          try {
            await EmailService.sendPaymentConfirmation({
              studentName: `${foundStudent.student?.firstName || ''} ${foundStudent.student?.lastName || ''}`.trim() || 'Student',
              studentId: uniqueId,
              paymentId: order_id,
              totalAmountDue: totalFee,
              amountPaid: paidAmount,
              email: studentEmail,
            });
          } catch (emailError) {
            console.warn('[Payment] Payment confirmed, but receipt email failed:', emailError.message);
          }
        }
      }

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        `Payment status is ${paymentStatus}.`,
        {
          cashfree_status: cfOrderStatus,
          fee_status: paymentStatus,
          payment_method: 'Online Transfer',
          fee: updatedFee,
        }
      );
    } catch (error) {
      console.error('Cashfree payment verification error:', error?.message);
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message || 'Failed to verify payment.'
      );
    }
  },
};

export default FeeController;
