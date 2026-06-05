const mongoose = require('mongoose');

const commentarySchema = new mongoose.Schema(
  {
    movieId: {
      type: String,
      required: true,
      unique: true,
    },
    movieTitle: String,
    script: {
      type: String,
      default: '',
    },
    audioPath: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Commentary', commentarySchema);
