const bcrypt = require('bcryptjs');
const { Store, User, Rating, sequelize } = require('../models');
const { validateName, validateEmail, validatePassword, validateAddress } = require('./authController');

const validateRatingValue = (rating) => {
  const val = parseInt(rating, 10);
  return !isNaN(val) && val >= 1 && val <= 5;
};

exports.getAllStores = async (req, res) => {
  // Ensure we safely cast the user identifier to a number, filtering out undefined, null or empty strings
  const rawUserId = req.user ? req.user.id : null;
  const parsedUserId = rawUserId ? parseInt(rawUserId, 10) : null;

  try {
    const stores = await Store.findAll({
      attributes: [
        'id', 'name', 'email', 'address', 'owner_id',
        [
          sequelize.literal(`(
            SELECT AVG(r.rating)::numeric(10,2)
            FROM ratings r
            WHERE r.store_id = "Store".id
          )`),
          'overall_rating'
        ],
        [
          sequelize.literal(`(
            SELECT COUNT(r.rating)
            FROM ratings r
            WHERE r.store_id = "Store".id
          )`),
          'rating_count'
        ],
        // Interpolate the user rating only if a valid, non-NaN integer is present
        ...(parsedUserId && !isNaN(parsedUserId) ? [
          [
            sequelize.literal(`(
              SELECT r.rating
              FROM ratings r
              WHERE r.store_id = "Store".id AND r.user_id = ${parsedUserId}
            )`),
            'user_rating'
          ],
          [
            sequelize.literal(`(
              SELECT r.review_text
              FROM ratings r
              WHERE r.store_id = "Store".id AND r.user_id = ${parsedUserId}
            )`),
            'user_review_text'
          ]
        ] : [])
      ],
      order: [['name', 'ASC']]
    });

    res.json(stores);
  } catch (error) {
    console.error('Error fetching stores:', error);
    res.status(500).json({ message: 'Server error while fetching stores' });
  }
};

exports.createStore = async (req, res) => {
  const { name, email, password, address } = req.body;

  // Validate Store Name
  if (!validateName(name)) {
    return res.status(400).json({ message: 'Store Name must be between 20 and 60 characters.' });
  }
  if (!validateEmail(email)) {
    return res.status(400).json({ message: 'Please provide a valid email address.' });
  }
  if (!validatePassword(password)) {
    return res.status(400).json({ message: 'Password must be 8-16 characters and contain at least one uppercase letter and one special character.' });
  }
  if (!validateAddress(address)) {
    return res.status(400).json({ message: 'Address is required and must not exceed 400 characters.' });
  }

  // Start transaction
  const transaction = await sequelize.transaction();
  try {
    // 1. Check if email already exists
    const emailCheck = await User.findOne({ where: { email: email.trim().toLowerCase() } }, { transaction });
    if (emailCheck) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Email is already in use.' });
    }

    // 2. Check if store name already exists
    const nameCheck = await Store.findOne({ where: { name: name.trim() } }, { transaction });
    if (nameCheck) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Store Name is already registered.' });
    }

    // 3. Create Store Owner user
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const ownerName = `Store Owner - ${name.trim()}`.substring(0, 60);

    const user = await User.create({
      name: ownerName,
      email: email.trim().toLowerCase(),
      password_hash: passwordHash,
      address: address.trim(),
      role: 'store_owner',
    }, { transaction });

    // 4. Create Store record
    const store = await Store.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      address: address.trim(),
      owner_id: user.id,
    }, { transaction });

    await transaction.commit();

    res.status(201).json({
      message: 'Store and Owner account created successfully',
      store: {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Error creating store:', error);
    res.status(500).json({ message: 'Server error while creating store' });
  }
};

exports.rateStore = async (req, res) => {
  const storeId = req.params.id;
  const { rating, review_text } = req.body;
  const userId = req.user.id;

  if (!validateRatingValue(rating)) {
    return res.status(400).json({ message: 'Rating must be an integer between 1 and 5.' });
  }

  // Validate review text length (max 500 characters)
  const cleanReview = review_text ? String(review_text).trim() : null;
  if (cleanReview && cleanReview.length > 500) {
    return res.status(400).json({ message: 'Review comment cannot exceed 500 characters.' });
  }

  try {
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    // Upsert rating
    let ratingRecord = await Rating.findOne({ where: { user_id: userId, store_id: storeId } });
    if (ratingRecord) {
      ratingRecord.rating = parseInt(rating, 10);
      ratingRecord.review_text = cleanReview;
      await ratingRecord.save();
    } else {
      await Rating.create({
        user_id: userId,
        store_id: storeId,
        rating: parseInt(rating, 10),
        review_text: cleanReview
      });
    }

    // Fetch stats
    const stats = await Rating.findOne({
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'overall_rating'],
        [sequelize.fn('COUNT', sequelize.col('rating')), 'rating_count']
      ],
      where: { store_id: storeId },
      raw: true
    });

    const overallRating = stats ? Number(stats.overall_rating || 0).toFixed(2) : '0.00';
    const ratingCount = stats ? parseInt(stats.rating_count || 0, 10) : 0;

    res.json({
      message: 'Rating submitted successfully',
      overallRating,
      ratingCount,
      userRating: parseInt(rating, 10),
      userReviewText: cleanReview,
    });
  } catch (error) {
    console.error('Error rating store:', error);
    res.status(500).json({ message: 'Server error while submitting rating' });
  }
};

exports.getStoreOwnerDashboard = async (req, res) => {
  const userId = req.user.id;

  try {
    const store = await Store.findOne({ where: { owner_id: userId } });
    if (!store) {
      return res.status(404).json({ message: 'No store associated with this store owner account.' });
    }

    // Fetch avg rating
    const stats = await Rating.findOne({
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'overall_rating'],
        [sequelize.fn('COUNT', sequelize.col('rating')), 'rating_count']
      ],
      where: { store_id: store.id },
      raw: true
    });

    const avgRating = stats ? Number(stats.overall_rating || 0).toFixed(2) : '0.00';
    const totalRatings = stats ? parseInt(stats.rating_count || 0, 10) : 0;

    // Fetch ratings list (include user details)
    const ratings = await Rating.findAll({
      where: { store_id: store.id },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['name', 'email', 'address']
        }
      ],
      order: [['updated_at', 'DESC']]
    });

    // Flatten representation for frontend component compatibility
    const formattedRatings = ratings.map(r => ({
      name: r.user.name,
      email: r.user.email,
      address: r.user.address,
      rating: r.rating,
      review_text: r.review_text,
      updated_at: r.updated_at,
    }));

    res.json({
      store: {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address
      },
      avgRating,
      totalRatings,
      ratings: formattedRatings,
    });
  } catch (error) {
    console.error('Error fetching store owner dashboard data:', error);
    res.status(500).json({ message: 'Server error while fetching dashboard data' });
  }
};

exports.getAdminDashboard = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalStores = await Store.count();
    const totalRatings = await Rating.count();

    res.json({
      totalUsers,
      totalStores,
      totalRatings,
    });
  } catch (error) {
    console.error('Error fetching admin dashboard data:', error);
    res.status(500).json({ message: 'Server error while fetching dashboard data' });
  }
};

exports.getStoreReviews = async (req, res) => {
  const storeId = req.params.id;

  try {
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    const ratings = await Rating.findAll({
      where: { store_id: storeId },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['name']
        }
      ],
      order: [['updated_at', 'DESC']]
    });

    const reviews = ratings.map(r => ({
      name: r.user.name,
      rating: r.rating,
      review_text: r.review_text,
      updated_at: r.updated_at
    }));

    res.json({
      storeName: store.name,
      reviews
    });
  } catch (error) {
    console.error('Error fetching store reviews:', error);
    res.status(500).json({ message: 'Server error while fetching reviews' });
  }
};

