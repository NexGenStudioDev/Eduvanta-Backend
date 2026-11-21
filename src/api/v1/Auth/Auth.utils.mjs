import Authentication from './Auth.model.mjs';
import jwt from 'jsonwebtoken';
import env_Constant from '../../../constant/env.constant.mjs';
import { SignUp_Validator } from './Auth.validator.mjs';

class AuthUtility {
  async SignUP_Validator({ name, email, password, confirm_Password }) {
    try {
      let { error } = SignUp_Validator.validate({
        name: name,
        email: email,
        password: password,
        confirm_Password: confirm_Password,
      });

      if (error) {
        throw new Error(error.message);
      }

      return true;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  extractRawToken(input) {
    if (!input) return null;
    let token = '';

    if (typeof input === 'string') {
      token = input;
    } else if (typeof input === 'object') {
      token =
        input.cookies?.token ||
        input.headers?.authorization ||
        input.headers?.Authorization ||
        input.headers?.['x-access-token'] ||
        input.headers?.['token'] ||
        '';
    }

    if (!token || typeof token !== 'string') return null;

    token = token.trim();

    // Decode URL component if encoded (e.g. Bearer%20eyJ...)
    try {
      if (token.includes('%')) {
        token = decodeURIComponent(token);
      }
    } catch {
      // ignore URI decode error
    }

    // Repeatedly strip outer quotes and Bearer prefix if nested or combined
    let prev = '';
    while (token !== prev && token.length > 0) {
      prev = token;
      token = token.trim();
      if (
        (token.startsWith('"') && token.endsWith('"')) ||
        (token.startsWith('\'') && token.endsWith('\''))
      ) {
        token = token.slice(1, -1).trim();
      }
      if (/^bearer\s+/i.test(token)) {
        token = token.replace(/^bearer\s+/i, '').trim();
      }
    }

    // Guard against literal placeholder strings
    if (
      !token ||
      token === 'undefined' ||
      token === 'null' ||
      token === '[object Object]'
    ) {
      return null;
    }

    return token;
  }

  DecodeToken = async (tokenOrReq) => {
    const token = this.extractRawToken(tokenOrReq);

    if (!token) {
      const err = new Error('Unauthorized User: Missing or empty token');
      err.status = 401;
      err.statusCode = 401;
      throw err;
    }

    const jwtToken = token;
    const parts = jwtToken.split('.');

    // Fast-path JWT format validation: JWT consists of 3 dot-separated Base64 segments
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
      const err = new Error('Unauthorized User: Malformed token structure');
      err.status = 401;
      err.statusCode = 401;
      throw err;
    }

    const secret = env_Constant.JWT_SECRET || process.env.JWT_SECRET;
    if (!secret) {
      const err = new Error('Authentication is not configured');
      err.status = 503;
      err.statusCode = 503;
      throw err;
    }

    let decoded;
    let lastError;
    try {
      decoded = jwt.verify(jwtToken, secret, { algorithms: ['HS256'] });
    } catch (error) {
      lastError = error;
    }

    const email =
      decoded?.email ||
      decoded?.user?.email ||
      decoded?.data?.email ||
      (typeof decoded?.sub === 'string' && decoded.sub.includes('@')
        ? decoded.sub
        : null);

    if (!email) {
      if (
        lastError &&
        (lastError.name === 'TokenExpiredError' || lastError.status === 401)
      ) {
        const message =
          lastError.name === 'TokenExpiredError'
            ? 'Unauthorized User: Token has expired'
            : lastError.message;
        const err = new Error(message);
        err.status = 401;
        err.statusCode = 401;
        throw err;
      }
      const err = new Error('Unauthorized User: Missing email in token');
      err.status = 401;
      err.statusCode = 401;
      throw err;
    }

    return email;
  };

  FindByEmail = async (email) => {
    return Authentication.findOne({ email: email });
  };
}

export default new AuthUtility();
