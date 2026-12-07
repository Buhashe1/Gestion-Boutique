const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:5000/api/auth/google/callback"
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails[0].value;
      let user = await prisma.user.findUnique({ 
        where: { email },
        include: { shop: true }
      });

      if (!user) {
        // ✅ Crée d'abord une boutique, puis l'utilisateur lié
        const shopName = (profile.displayName || email.split('@')[0]) + ' Boutique';
        const slug = shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).substring(2, 6);
        
        const shop = await prisma.shop.create({
          data: {
            name: shopName,
            slug,
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          }
        });

        user = await prisma.user.create({
          data: {
            email: email,
            name: profile.displayName,
            googleId: profile.id,
            role: 'owner',
            shopId: shop.id
          },
          include: { shop: true }
        });
      } else if (!user.googleId) {
        // Utilisateur existant (créé par email/password) → lie son compte Google
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId: profile.id },
          include: { shop: true }
        });
      }
      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({ 
      where: { id },
      include: { shop: true }
    });
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;