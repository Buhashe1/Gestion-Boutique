const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const morgan = require('morgan');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const passport = require('passport');
const { PrismaClient } = require('@prisma/client');

dotenv.config();
require('./config/passport');

const app = express();
const prisma = new PrismaClient();
const tenantMiddleware = require('./middlewares/tenant');

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));
app.use(passport.initialize());
app.use(passport.session());

// ============ MIDDLEWARE JWT ============
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Non authentifié' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.shopId = decoded.shopId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }
};

// ============ UPLOAD IMAGES ============
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });
app.use('/uploads', express.static('uploads'));
app.post('/api/upload', authenticate, tenantMiddleware, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier' });
  res.json({ imageUrl: `http://localhost:5000/uploads/${req.file.filename}` });
});

// ============ PRODUITS ============
app.get('/api/products', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { shopId: req.shopId },
      include: { supplier: true }
    });
    res.json(products);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/products/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const product = await prisma.product.findFirst({
      where: { id, shopId: req.shopId },
      include: {
        supplier: true,
        saleItems: { include: { sale: { include: { client: true } } } },
        stockMovements: { orderBy: { movementDate: 'desc' }, take: 10 },
        purchaseItems: true
      }
    });
    if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
    const totalRevenue = product.saleItems.reduce((s, i) => s + Number(i.subtotal), 0);
    const totalSold = product.saleItems.reduce((s, i) => s + i.quantity, 0);
    const uniqueBuyers = new Set(product.saleItems.map(i => i.sale.clientId)).size;
    let avgPurchasePrice = null;
    if (product.purchaseItems.length) {
      const totalCost = product.purchaseItems.reduce((s, p) => s + Number(p.unitPrice) * p.quantity, 0);
      const totalQty = product.purchaseItems.reduce((s, p) => s + p.quantity, 0);
      avgPurchasePrice = totalCost / totalQty;
    }
    res.json({ ...product, stats: { totalRevenue, totalSold, uniqueBuyers, avgPurchasePrice } });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/products', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { name, description, imageUrl, price, stockQuantity, supplierId } = req.body;
    const product = await prisma.product.create({
      data: {
        name, description, imageUrl: imageUrl || null,
        price: parseFloat(price), stockQuantity: stockQuantity || 0,
        supplierId: supplierId ? parseInt(supplierId) : null,
        shopId: req.shopId
      }
    });
    if (stockQuantity > 0) await prisma.stockMovement.create({
      data: { productId: product.id, quantity: stockQuantity, reason: 'initial_stock', shopId: req.shopId }
    });
    res.status(201).json(product);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.delete('/api/products/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.product.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Produit non trouvé' });
    await prisma.product.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put('/api/products/:id/stock', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { quantity, reason, description, imageUrl } = req.body;
    const existing = await prisma.product.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Produit non trouvé' });
    const product = await prisma.product.update({ where: { id }, data: { stockQuantity: { increment: quantity } } });
    await prisma.stockMovement.create({ data: { productId: id, quantity, reason, description, imageUrl, shopId: req.shopId } });
    res.json(product);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/products/:id/movements', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const movements = await prisma.stockMovement.findMany({
      where: { productId: parseInt(req.params.id), shopId: req.shopId },
      orderBy: { movementDate: 'desc' }
    });
    res.json(movements);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/products/:id/buyers', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const saleItems = await prisma.saleItem.findMany({
      where: { productId: parseInt(req.params.id), sale: { shopId: req.shopId } },
      include: { sale: { include: { client: true } } }
    });
    const buyers = saleItems.map(item => ({
      clientName: item.sale.client?.name || 'Inconnu',
      email: item.sale.client?.email, phone: item.sale.client?.phone,
      address: item.sale.client?.address, quantity: item.quantity,
      total: Number(item.subtotal), status: item.sale.status, saleDate: item.sale.saleDate
    }));
    res.json(buyers);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// ============ CLIENTS ============
app.get('/api/clients', authenticate, tenantMiddleware, async (req, res) => {
  try { res.json(await prisma.client.findMany({ where: { shopId: req.shopId } })); }
  catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/clients', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const client = await prisma.client.create({ data: { ...req.body, shopId: req.shopId } });
    res.status(201).json(client);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/clients/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.client.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Client non trouvé' });
    await prisma.client.delete({ where: { id } });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/clients/debtors', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const sales = await prisma.sale.findMany({
      where: { status: 'pending', shopId: req.shopId },
      include: { client: true, items: { include: { product: true } } },
      distinct: ['clientId']
    });
    const result = sales.filter(s => s.client).map(s => ({
      id: s.client.id, name: s.client.name, phone: s.client.phone, email: s.client.email,
      debtAmount: Number(s.totalAmount) - Number(s.paidAmount),
      saleId: s.id, saleDate: s.saleDate,
      productName: s.items[0]?.product?.name || 'Produit'
    }));
    res.json(result);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/clients/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const client = await prisma.client.findFirst({
      where: { id, shopId: req.shopId },
      include: { sales: { include: { items: { include: { product: true } } }, orderBy: { saleDate: 'desc' } } }
    });
    if (!client) return res.status(404).json({ error: 'Client non trouvé' });
    const totalSpent = client.sales.reduce((s, sale) => s + Number(sale.totalAmount), 0);
    const totalDebt = client.sales.reduce((s, sale) => s + (sale.status === 'pending' ? Number(sale.totalAmount) - Number(sale.paidAmount) : 0), 0);
    const productCount = {};
    client.sales.forEach(sale => sale.items.forEach(item => productCount[item.product.name] = (productCount[item.product.name] || 0) + item.quantity));
    const favoriteProduct = Object.keys(productCount).length ? Object.keys(productCount).reduce((a,b) => productCount[a] > productCount[b] ? a : b) : null;
    res.json({ ...client, totalSpent, totalDebt, favoriteProduct });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ VENTES ============
app.post('/api/sales', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { clientId, clientData, items, paidAmount } = req.body;
    let finalClientId = clientId;
    if (!clientId && clientData) {
      const newClient = await prisma.client.create({
        data: { name: clientData.name, email: clientData.email, phone: clientData.phone, shopId: req.shopId }
      });
      finalClientId = newClient.id;
    }
    let totalAmount = 0;
    const saleItemsData = [];
    for (const item of items) {
      const product = await prisma.product.findFirst({ where: { id: item.productId, shopId: req.shopId } });
      if (!product) throw new Error(`Produit ${item.productId} inexistant`);
      const subtotal = Number(product.price) * item.quantity;
      totalAmount += subtotal;
      saleItemsData.push({ productId: item.productId, quantity: item.quantity, unitPrice: product.price, subtotal });
      await prisma.product.update({ where: { id: item.productId }, data: { stockQuantity: { decrement: item.quantity } } });
      await prisma.stockMovement.create({ data: { productId: item.productId, quantity: -item.quantity, reason: 'vente', shopId: req.shopId } });
    }
    const status = paidAmount >= totalAmount ? 'completed' : 'pending';
    const sale = await prisma.sale.create({
      data: { clientId: finalClientId, totalAmount, paidAmount: paidAmount || 0, status, shopId: req.shopId, items: { create: saleItemsData } },
      include: { items: { include: { product: true } }, client: true }
    });
    res.status(201).json(sale);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/sales/pay-debt', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { saleId, amount } = req.body;
    const sale = await prisma.sale.findFirst({ where: { id: saleId, shopId: req.shopId } });
    if (!sale) return res.status(404).json({ error: 'Vente non trouvée' });
    const newPaid = Number(sale.paidAmount) + amount;
    if (newPaid > Number(sale.totalAmount)) return res.status(400).json({ error: 'Montant dépasse la dette' });
    await prisma.debtPayment.create({ data: { clientId: sale.clientId, saleId, amount, shopId: req.shopId } });
    await prisma.sale.update({ where: { id: saleId }, data: { paidAmount: newPaid, status: newPaid >= Number(sale.totalAmount) ? 'completed' : 'pending' } });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/sales', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const sales = await prisma.sale.findMany({
      where: { shopId: req.shopId },
      include: { client: true, items: { include: { product: true } } },
      orderBy: { saleDate: 'desc' }, take: 50
    });
    res.json(sales);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/sales/revenue', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { period } = req.query;
    let startDate = new Date();
    if (period === 'day') startDate.setHours(0,0,0,0);
    else if (period === 'week') startDate.setDate(startDate.getDate() - startDate.getDay());
    else if (period === 'month') startDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    else if (period === 'year') startDate = new Date(startDate.getFullYear(), 0, 1);
    const sales = await prisma.sale.findMany({ where: { shopId: req.shopId, saleDate: { gte: startDate } } });
    const revenue = sales.reduce((s, sale) => s + Number(sale.paidAmount), 0);
    res.json({ revenue });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ STATISTIQUES ============
app.get('/api/stats/best-selling', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const items = await prisma.saleItem.findMany({
      where: { sale: { shopId: req.shopId } },
      include: { product: true }
    });
    const sales = {};
    items.forEach(item => {
      if (!sales[item.productId]) sales[item.productId] = { name: item.product.name, quantity: 0, revenue: 0 };
      sales[item.productId].quantity += item.quantity;
      sales[item.productId].revenue += Number(item.subtotal);
    });
    const sorted = Object.values(sales).sort((a,b) => b.quantity - a.quantity).slice(0,5);
    res.json(sorted);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/stats/worst-selling', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const items = await prisma.saleItem.findMany({
      where: { sale: { shopId: req.shopId } },
      include: { product: true }
    });
    const sales = {};
    items.forEach(item => {
      if (!sales[item.productId]) sales[item.productId] = { name: item.product.name, quantity: 0 };
      sales[item.productId].quantity += item.quantity;
    });
    const allProducts = await prisma.product.findMany({ where: { shopId: req.shopId } });
    allProducts.forEach(p => { if (!sales[p.id]) sales[p.id] = { name: p.name, quantity: 0 }; });
    const sorted = Object.values(sales).sort((a,b) => a.quantity - b.quantity).slice(0,5);
    res.json(sorted);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/stats/monthly-revenue', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const result = await prisma.$queryRaw`
      SELECT TO_CHAR(DATE_TRUNC('month', sale_date), 'YYYY-MM') as month, SUM(paid_amount) as revenue
      FROM sales WHERE shop_id = ${req.shopId} AND sale_date >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', sale_date) ORDER BY month ASC`;
    res.json(result);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ DÉPENSES ============
app.get('/api/expenses', authenticate, tenantMiddleware, async (req, res) => {
  try { res.json(await prisma.expense.findMany({ where: { shopId: req.shopId }, orderBy: { expenseDate: 'desc' } })); }
  catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/expenses', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const exp = await prisma.expense.create({
      data: { title: req.body.title, description: req.body.description, amount: parseFloat(req.body.amount), shopId: req.shopId }
    });
    res.status(201).json(exp);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/expenses/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.expense.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Dépense non trouvée' });
    await prisma.expense.delete({ where: { id } });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ PARAMÈTRES ============
app.get('/api/settings', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const settings = await prisma.setting.findMany({ where: { shopId: req.shopId } });
    const obj = {};
    settings.forEach(s => obj[s.key] = s.value);
    res.json(obj);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/settings', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const setting = await prisma.setting.upsert({
      where: { shopId_key: { shopId: req.shopId, key: req.body.key } },
      update: { value: req.body.value },
      create: { key: req.body.key, value: req.body.value, shopId: req.shopId }
    });
    res.json(setting);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ FOURNISSEURS ============
app.get('/api/suppliers', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      where: { shopId: req.shopId },
      include: { products: true },
      orderBy: { name: 'asc' }
    });
    res.json(suppliers);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/suppliers/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const supplier = await prisma.supplier.findFirst({
      where: { id, shopId: req.shopId },
      include: {
        purchases: { include: { items: { include: { product: true } }, payments: true }, orderBy: { purchaseDate: 'desc' } },
        products: true
      }
    });
    if (!supplier) return res.status(404).json({ error: 'Fournisseur non trouvé' });
    const totalDebt = supplier.purchases.reduce((sum, p) => sum + (Number(p.totalAmount) - Number(p.paidAmount)), 0);
    res.json({ ...supplier, totalDebt });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/suppliers', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const supplier = await prisma.supplier.create({ data: { ...req.body, shopId: req.shopId } });
    res.status(201).json(supplier);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/suppliers/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.supplier.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Fournisseur non trouvé' });
    const supplier = await prisma.supplier.update({ where: { id }, data: req.body });
    res.json(supplier);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/suppliers/:id', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.supplier.findFirst({ where: { id, shopId: req.shopId } });
    if (!existing) return res.status(404).json({ error: 'Fournisseur non trouvé' });
    await prisma.supplier.delete({ where: { id } });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ ACHATS FOURNISSEURS ============
app.post('/api/purchases', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { supplierId, items, paidAmount, notes } = req.body;
    const supplier = await prisma.supplier.findFirst({ where: { id: parseInt(supplierId), shopId: req.shopId } });
    if (!supplier) return res.status(404).json({ error: 'Fournisseur non trouvé' });
    let totalAmount = 0;
    const purchaseItemsData = [];
    for (const item of items) {
      const product = await prisma.product.findFirst({ where: { id: item.productId, shopId: req.shopId } });
      if (!product) throw new Error(`Produit ${item.productId} inexistant`);
      const subtotal = Number(item.unitPrice) * item.quantity;
      totalAmount += subtotal;
      purchaseItemsData.push({ productId: item.productId, quantity: item.quantity, unitPrice: item.unitPrice, subtotal });
      await prisma.product.update({ where: { id: item.productId }, data: { stockQuantity: { increment: item.quantity } } });
      await prisma.stockMovement.create({ data: { productId: item.productId, quantity: item.quantity, reason: 'achat_fournisseur', description: `Achat fournisseur`, shopId: req.shopId } });
    }
    const status = paidAmount >= totalAmount ? 'completed' : 'pending';
    const purchase = await prisma.purchase.create({
      data: { supplierId: parseInt(supplierId), totalAmount, paidAmount: paidAmount || 0, status, notes, shopId: req.shopId, items: { create: purchaseItemsData } },
      include: { items: { include: { product: true } }, supplier: true }
    });
    res.status(201).json(purchase);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/purchases', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const purchases = await prisma.purchase.findMany({
      where: { shopId: req.shopId },
      include: { supplier: true, items: { include: { product: true } } },
      orderBy: { purchaseDate: 'desc' }
    });
    res.json(purchases);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/purchases/pay-debt', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const { purchaseId, amount, notes } = req.body;
    const purchase = await prisma.purchase.findFirst({ where: { id: purchaseId, shopId: req.shopId } });
    if (!purchase) return res.status(404).json({ error: 'Achat non trouvé' });
    const newPaid = Number(purchase.paidAmount) + amount;
    if (newPaid > Number(purchase.totalAmount)) return res.status(400).json({ error: 'Montant dépasse la dette' });
    await prisma.supplierPayment.create({ data: { purchaseId, amount, notes } });
    await prisma.purchase.update({ where: { id: purchaseId }, data: { paidAmount: newPaid, status: newPaid >= Number(purchase.totalAmount) ? 'completed' : 'pending' } });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/suppliers/stats/top', authenticate, tenantMiddleware, async (req, res) => {
  try {
    const topSuppliers = await prisma.purchase.groupBy({
      by: ['supplierId'],
      where: { shopId: req.shopId },
      _sum: { totalAmount: true },
      orderBy: { _sum: { totalAmount: 'desc' } },
      take: 5
    });
    const suppliers = await prisma.supplier.findMany({ where: { shopId: req.shopId } });
    const result = topSuppliers.map(ts => ({ supplier: suppliers.find(s => s.id === ts.supplierId), totalAmount: ts._sum.totalAmount }));
    res.json(result);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ============ AUTHENTIFICATION ============
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, shopName, phone, address } = req.body;
    if (!email || !password || !shopName) {
      return res.status(400).json({ error: 'Email, mot de passe et nom de boutique requis' });
    }
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'Cet email est déjà utilisé' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const slug = shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).substring(2, 6);
    const result = await prisma.$transaction(async (tx) => {
      const shop = await tx.shop.create({
        data: { name: shopName, phone: phone || null, address: address || null, slug, trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) }
      });
      const user = await tx.user.create({
        data: { email, password: hashedPassword, role: 'owner', shopId: shop.id }
      });
      return { shop, user };
    });
    res.status(201).json({ message: 'Boutique créée', userId: result.user.id, shopId: result.shop.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email }, include: { shop: true } });
    if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    if (!user.password) return res.status(401).json({ error: 'Ce compte utilise Google. Connectez-vous avec Google.' });
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    const token = jwt.sign(
      { userId: user.id, email: user.email, shopId: user.shopId },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user.id, email: user.email, shopId: user.shopId, shopName: user.shop?.name || null, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ GOOGLE AUTH ============
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' })
);

app.get('/api/auth/google/callback',
  passport.authenticate('google', { failureRedirect: 'http://localhost:5173/login?error=google', session: false }),
  (req, res) => {
    const token = jwt.sign(
      { userId: req.user.id, email: req.user.email, shopId: req.user.shopId },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.redirect(`http://localhost:5173/?login=success&token=${token}`);
  }
);

app.get('/api/auth/logout', (req, res) => {
  req.logout(() => { res.redirect('http://localhost:5173/'); });
});

// ============ /api/me (JWT) ============
app.get('/api/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId }, include: { shop: true } });
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ id: user.id, email: user.email, shopId: user.shopId, shopName: user.shop?.name, role: user.role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`));