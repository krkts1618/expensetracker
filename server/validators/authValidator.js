import { body } from 'express-validator';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_POLICY_MESSAGE =
  'Password must be 8-128 characters and include uppercase, lowercase, number, and special character.';

export const validateRegister = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters.'),
  body('email')
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .isLength({ max: 254 })
    .withMessage('Email address cannot exceed 254 characters.'),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/[A-Z]/)
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/[a-z]/)
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/[0-9]/)
    .withMessage(PASSWORD_POLICY_MESSAGE)
    .matches(/[^A-Za-z0-9]/)
    .withMessage(PASSWORD_POLICY_MESSAGE),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your password.')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

export const validateLogin = [
  body('email')
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Password is required.'),
];
