import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../../../utils/apiError.js';

export class AuthService {
  static generateToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role
    };

    const secret = process.env.JWT_SECRET || 'fallback_secret_key_change_in_production';
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

    return jwt.sign(payload, secret, { expiresIn });
  }

  static async login(email, password) {
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Your account is deactivated. Please contact an administrator');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = this.generateToken(user);

    // Sanitize user output
    const userObj = user.toObject();
    delete userObj.password;

    return { user: userObj, token };
  }

  static async getMe(userId) {
    const user = await User.findById(userId).select('-password');
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }
}

export default AuthService;
