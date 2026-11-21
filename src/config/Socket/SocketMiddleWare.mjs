import AuthUtils from '../../api/v1/Auth/Auth.utils.mjs';
import Authentication from '../../api/v1/Auth/Auth.model.mjs';

const Socket_Middleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next();

    const email = await AuthUtils.DecodeToken(token);
    const role = await Authentication.checkRole(email);
    socket.data.user = { email, role };
    next();
  } catch {
    // Public sockets remain available for public site configuration and courses.
    socket.data.user = null;
    next();
  }
};

export default Socket_Middleware;
