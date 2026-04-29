import { z } from 'zod';

export const ReportSchema = z.object({
  household_id: z.string().min(1, 'household_id is required'),
  resource_type: z.enum(['water', 'electricity', 'waste'], {
    errorMap: () => ({ message: "resource_type must be 'water', 'electricity', or 'waste'" }),
  }),
  quantity: z.number({ invalid_type_error: 'quantity must be a number' }).positive('quantity must be positive').max(10000, 'quantity seems too large'),
  unit: z.string().min(1).max(20),
  channel: z.enum(['manual', 'ivr', 'sms', 'voice', 'analog']).default('manual'),
  notes: z.string().max(500).optional(),
});

export const HouseholdSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2).max(100),
  area: z.string().min(2).max(100),
  language: z.enum(['en', 'hi', 'mr', 'ta', 'te']).default('en'),
  phone: z.string().max(15).optional(),
  analog: z.boolean().default(false),
});

export const NudgeSchema = z.object({
  type: z.enum(['alert', 'tip', 'praise']).default('tip'),
  area: z.string().max(100).optional(),
  message: z.string().min(5).max(500),
  resource: z.enum(['water', 'electricity', 'waste']).optional(),
  icon: z.string().max(10).optional(),
  action: z.string().max(200).optional(),
  reward_pts: z.number().int().min(0).max(500).default(0),
  language: z.enum(['en', 'hi', 'mr', 'ta', 'te']).default('en'),
});

export const LoginSchema = z.object({
  username: z.string().min(1, 'Username required'),
  password: z.string().min(1, 'Password required'),
});
