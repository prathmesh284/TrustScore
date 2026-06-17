const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Store } = require('../models');

// Validation Helpers
const validateName = (name) => {
  return typeof name === 'string' && name.trim().length >= 20 && name.trim().length <= 60;
};

const validateAddress = (address) => {
  return typeof address === 'string' && address.trim().length > 0 && address.trim().length <= 400;
};

const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 8 || password.length > 16) {
    return false;
  }
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return hasUppercase && hasSpecial;
};

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === 'string' && emailRegex.test(email.trim());
};

exports.register = async (req, res) => {
  const { name, email, password, address } = req.body;

  // Enforce Form Validations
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
      role: 'normal',
    });

    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role,
    };
    
    // Generate Token
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: userResponse,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const emailLower = email.trim().toLowerCase();
    const user = await User.findOne({ where: { email: emailLower } });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // If Store Owner, fetch their associated store
    let storeId = null;
    if (user.role === 'store_owner') {
      const store = await Store.findOne({ where: { owner_id: user.id } });
      if (store) {
        storeId = store.id;
      }
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role, storeId },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
        role: user.role,
        storeId,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

exports.updatePassword = async (req, res) => {
  const { newPassword } = req.body;
  const userId = req.user.id;

  if (!validatePassword(newPassword)) {
    return res.status(400).json({ message: 'Password must be 8-16 characters and contain at least one uppercase letter and one special character.' });
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await User.update({ password_hash: passwordHash }, { where: { id: userId } });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Password update error:', error);
    res.status(500).json({ message: 'Server error during password update' });
  }
};

module.exports.validateName = validateName;
module.exports.validateAddress = validateAddress;
module.exports.validatePassword = validatePassword;
module.exports.validateEmail = validateEmail;
