import { fieldArrayChain, requiredDecimalChain, requiredIntegerChain } from '../validation.rules';

export const generateTrainerPayoutRules = [
  fieldArrayChain('trainer_payout', { name: 'Trainer Payout', min: 1 }),
  requiredIntegerChain('trainer_payout.*.trainer_id', { name: 'Trainer id' }),
  requiredDecimalChain('trainer_payout.*.amount', { name: 'Amount' }),
];
