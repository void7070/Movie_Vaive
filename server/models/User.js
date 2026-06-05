const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    maxlength: 50,
  },
  email: {
    type: String,
    trim: true,
    unique: true,
  },
  password: {
    type: String,
    minlength: 5,
  },
  lastname: {
    type: String,
    maxlength: 50,
  },
  role: {
    type: Number,
    default: 0,
  },
  image: String,
  token: String,
  tokenExp: Number,
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.methods.generateToken = async function () {
  const token = jwt.sign(
    { _id: this._id.toHexString() },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  const tokenExp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  this.token = token;
  this.tokenExp = tokenExp;
  await this.save();
  return { token, tokenExp };
};

userSchema.statics.findByToken = async function (token) {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
  return this.findOne({ _id: decoded._id, token });
};

module.exports = mongoose.model('User', userSchema);
