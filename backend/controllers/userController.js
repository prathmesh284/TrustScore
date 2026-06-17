const bcrypt = require('bcryptjs');
const { User, sequelize } = require('../models');
const { validateName, validateEmail, validatePassword, validateAddress } = require('./authController');

exports.getAllUsers = async (req, res) => {
  try {
    // We select users, and if they are a store owner, we fetch their store's average rating.
    const users = await User.findAll({
      attributes: [
        'id', 'name', 'email', 'address', 'role', 'created_at',
        [
          sequelize.literal(`(
            SELECT AVG(r.rating)::numeric(10,2)
            FROM ratings r
            JOIN stores s ON s.id = r.store_id
            WHERE s.owner_id = "User".id
          )`),
          'rating'
        ]
      ],
      order: [['created_at', 'DESC']]
    });

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error while fetching users' });
  }
};

exports.createUser = async (req, res) => {
  const { name, email, password, address, role } = req.body;

  // Enforce role checks. Only allow admin to create normal and admin users.
  if (!role || !['admin', 'normal'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Only admin and normal users can be created directly.' });
  }

  // Validate fields
  if (!validateName(name)) {
    return res.status(400).json({ message: 'Name must be between 20 and 60 characters.' });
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

  try {
    // Check if email already exists
    const emailLower = email.trim().toLowerCase();
    const userCheck = await User.findOne({ where: { email: emailLower } });
    if (userCheck) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: emailLower,
      password_hash: passwordHash,
      address: address.trim(),
      role,
    });

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
        role: user.role,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ message: 'Server error while creating user' });
  }
};
