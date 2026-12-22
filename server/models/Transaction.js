import mongoose from 'mongoose';
import { ALL_CATEGORIES, isValidCategoryForType } from '../constants/categories.js';

const TRANSACTION_TYPES = ['income', 'expense'];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Transaction title is required.'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters.'],
      maxlength: [100, 'Title cannot exceed 100 characters.'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required.'],
      validate: {
        validator: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Amount must be a positive number greater than zero.',
      },
    },
    type: {
      type: String,
      required: [true, 'Transaction type is required.'],
      enum: {
        values: TRANSACTION_TYPES,
        message: 'Transaction type must be either "income" or "expense".',
      },
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      enum: {
        values: ALL_CATEGORIES,
        message: 'Category is not in the allowed categories list.',
      },
      validate: {
        validator: function validateCategoryMatchesType(value) {
          if (!this || !this.type) {
            return ALL_CATEGORIES.includes(value);
          }
          return isValidCategoryForType(value, this.type);
        },
        message: 'Category is invalid for the selected transaction type.',
      },
    },
    date: {
      type: Date,
      required: [true, 'Transaction date is required.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound indexes for multi-user date, type, and category filtering
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1 });
transactionSchema.index({ userId: 1, category: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export { TRANSACTION_TYPES };
export default Transaction;
