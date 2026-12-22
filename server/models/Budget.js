import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
    },
    month: {
      type: Number,
      required: [true, 'Budget month is required.'],
      min: [1, 'Month must be between 1 and 12.'],
      max: [12, 'Month must be between 1 and 12.'],
      validate: {
        validator: Number.isInteger,
        message: 'Month must be an integer between 1 and 12.',
      },
    },
    year: {
      type: Number,
      required: [true, 'Budget year is required.'],
      min: [2000, 'Year must be 2000 or later.'],
      max: [2100, 'Year must be 2100 or earlier.'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be a valid integer.',
      },
    },
    monthlyLimit: {
      type: Number,
      required: [true, 'Monthly limit is required.'],
      validate: {
        validator: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Monthly limit must be a positive number greater than zero.',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Ensures each independent user has at most one monthly budget document per month/year
budgetSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });

const Budget = mongoose.model('Budget', budgetSchema);

export default Budget;
