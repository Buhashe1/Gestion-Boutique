// backend/middlewares/tenant.js
const tenantMiddleware = (req, res, next) => {
  if (!req.shopId) {
    return res.status(403).json({ error: 'Aucune boutique associée à ce compte' });
  }
  next();
};

module.exports = tenantMiddleware;