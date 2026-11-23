import { request, response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import SendResponse from '../../../utils/SendResponse.mjs';
import AuthenticationSchema from './Auth.model.mjs';
import AuthConstant from './Auth.constant.mjs';
import AuthService from './Auth.service.mjs';
import StatusCodeConstant from '../../../constant/StatusCode.constant.mjs';
import envConstant from '../../../constant/env.constant.mjs';
import {
  validateLogin,
  validateCreateAdmin,
  validateUpdateAdmin,
} from './Auth.validator.mjs';

class AuthController {
  Logout(req, res) {
    res.clearCookie('token', {
      httpOnly: true,
      secure: envConstant.NODE_ENV === 'production',
      sameSite: envConstant.NODE_ENV === 'production' ? 'None' : 'Lax',
      path: '/',
    });
    return res.status(200).json({ status: true, message: 'Signed out successfully' });
  }

  async SignUP_Admin(req, res) {
    try {
      const { name, email, password } = req.body;

      const { CreatedUser, HashEmail } = await AuthService.CreateUser({
        name,
        email,
        password,
        role: 'admin',
      });

      res.cookie('token', HashEmail, {
        httpOnly: true,
        secure: envConstant.NODE_ENV === 'production',
        sameSite: envConstant.NODE_ENV === 'production' ? 'None' : 'Lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      SendResponse.success(res, 200, AuthConstant.USER_CREATED, {
        ...(CreatedUser?._doc || CreatedUser),
        token: HashEmail,
      });
    } catch (error) {
      SendResponse.error(
        res,
        error.status || StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message || 'Error creating admin'
      );
    }
  }

  async Login(req = request, res = response) {
    try {
      const { email, password } = validateLogin(req.body);
      const cleanEmail = email.toLowerCase().trim();

      const expectedAdminEmail = (envConstant.ADMIN_EMAIL || '').toLowerCase();
      const bootstrapPassword = envConstant.ADMIN_PASSWORD || '';

      let Find_User = await AuthenticationSchema.findOne({ email: cleanEmail });

      // Optional one-time root bootstrap. Both credentials must be explicitly
      // configured; there is no built-in account or password fallback.
      if (
        !Find_User &&
        expectedAdminEmail &&
        bootstrapPassword.length >= 12 &&
        cleanEmail === expectedAdminEmail &&
        password === bootstrapPassword
      ) {
        Find_User = await AuthenticationSchema.create({
          name: cleanEmail.split('@')[0],
          email: cleanEmail,
          password: await bcrypt.hash(bootstrapPassword, 12),
          role: 'super admin',
          provider_Name: 'System Administrator',
          email_verified: true,
          isActive: true,
        });
      }

      if (!Find_User) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      if (Find_User.isActive === false) {
        return res.status(403).json({ message: 'This account is inactive' });
      }

      // Password comparison
      let ComparePassword = false;
      if (Find_User.password) {
        try {
          ComparePassword = await bcrypt.compare(password, Find_User.password);
        } catch {
          ComparePassword = false;
        }
      }

      if (!ComparePassword) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const effectiveRole = Find_User.role === 'super_admin'
        ? 'super admin'
        : Find_User.role;

      // Keep role synced in DB if needed
      if (Find_User.save && Find_User.role !== effectiveRole) {
        Find_User.role = effectiveRole;
        await Find_User.save().catch(() => {});
      }

      // Generate JWT token
      const secret = envConstant.JWT_SECRET || process.env.JWT_SECRET;
      if (!secret) {
        return res.status(503).json({ message: 'Authentication is not configured' });
      }
      const token = jwt.sign(
        { email: cleanEmail, role: effectiveRole },
        secret,
        { expiresIn: envConstant.JWT_EXPIRES_IN || '7d' }
      );

      res.cookie('token', token, {
        httpOnly: true,
        secure: envConstant.NODE_ENV === 'production',
        sameSite: envConstant.NODE_ENV === 'production' ? 'None' : 'Lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      const responseData = {
        token,
        user: {
          _id: Find_User._id,
          name: Find_User.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          email_verified: Find_User.email_verified ?? true,
          profile_image: Find_User.picture || '/api/images/Student_Avtar.webp',
          role: effectiveRole,
          isActive: Find_User.isActive ?? true,
        },
      };

      return SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        AuthConstant.USER_LOGIN_SUCCESS,
        responseData
      );
    } catch (error) {
      console.error('[AuthController.Login error]:', error);
      return res.status(error.status || 400).json({
        message: error.message || 'Error logging in',
        error: error.message,
      });
    }
  }

  // Create Admin — Super Admin only
  Create_Admin = async (req, res) => {
    try {
      const validatedData = validateCreateAdmin(req.body);
      const newAdmin = await AuthService.createAdmin(validatedData);

      SendResponse.success(
        res,
        StatusCodeConstant.CREATED,
        'Administrator inducted successfully',
        newAdmin
      );
    } catch (error) {
      console.error('[AuthController.Create_Admin error]:', error.message);
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || 'Failed to create administrator'
      );
    }
  };

  // Get All Portal Administrators — Admin and Super Admin
  Get_All_Admins = async (req, res) => {
    try {
      const admins = await AuthService.getAllAdmins();
      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        'Administrators retrieved successfully',
        admins
      );
    } catch (error) {
      console.error('[AuthController.Get_All_Admins error]:', error.message);
      SendResponse.error(
        res,
        StatusCodeConstant.INTERNAL_SERVER_ERROR,
        error.message || 'Failed to retrieve administrators'
      );
    }
  };

  // Update Administrator — Super Admin only
  Update_Admin = async (req, res) => {
    try {
      const identifier = req.params.id || req.params.email || req.body.email || req.body.id;
      if (!identifier) {
        throw new Error('Administrator identifier or email is required');
      }

      const validatedData = validateUpdateAdmin(req.body);
      const updated = await AuthService.updateAdmin(identifier, validatedData);

      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        'Administrator updated successfully',
        updated
      );
    } catch (error) {
      console.error('[AuthController.Update_Admin error]:', error.message);
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || 'Failed to update administrator'
      );
    }
  };

  // Delete Administrator — Super Admin only
  Delete_Admin = async (req, res) => {
    try {
      const identifier = req.params.id || req.params.email || req.body.email || req.body.id;
      if (!identifier) {
        throw new Error('Administrator identifier or email is required');
      }

      const result = await AuthService.deleteAdmin(identifier);
      SendResponse.success(
        res,
        StatusCodeConstant.SUCCESS,
        result.message || 'Administrator removed successfully',
        result
      );
    } catch (error) {
      console.error('[AuthController.Delete_Admin error]:', error.message);
      SendResponse.error(
        res,
        StatusCodeConstant.BAD_REQUEST,
        error.message || 'Failed to remove administrator'
      );
    }
  };
}

export default new AuthController();
