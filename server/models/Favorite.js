const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
  {
    userFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    movieId: String,
    movieTitle: String,
    moviePost: String,
    movieRunTime: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Favorite', favoriteSchema);
