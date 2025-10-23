const jwt = require('jsonwebtoken');
const logger = require('./logger');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

/**
 * 生成JWT令牌
 */
function generateToken(payload) {
    try {
        return jwt.sign(payload, JWT_SECRET, {
            expiresIn: JWT_EXPIRES_IN,
            issuer: 'cashier-system',
            audience: 'cashier-users'
        });
    } catch (error) {
        logger.error('JWT令牌生成失败:', error);
        throw new Error('令牌生成失败');
    }
}

/**
 * 验证JWT令牌
 */
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET, {
            issuer: 'cashier-system',
            audience: 'cashier-users'
        });
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            throw new Error('令牌已过期');
        } else if (error.name === 'JsonWebTokenError') {
            throw new Error('无效的令牌');
        } else {
            logger.error('JWT令牌验证失败:', error);
            throw new Error('令牌验证失败');
        }
    }
}

/**
 * 解码JWT令牌（不验证）
 */
function decodeToken(token) {
    try {
        return jwt.decode(token);
    } catch (error) {
        logger.error('JWT令牌解码失败:', error);
        return null;
    }
}

/**
 * 刷新JWT令牌
 */
function refreshToken(token) {
    try {
        const decoded = verifyToken(token);
        // 移除过期时间等JWT标准字段
        const { iat, exp, iss, aud, ...payload } = decoded;
        return generateToken(payload);
    } catch (error) {
        throw error;
    }
}

module.exports = {
    generateToken,
    verifyToken,
    decodeToken,
    refreshToken
};
