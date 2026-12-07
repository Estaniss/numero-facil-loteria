export class LotteryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LotteryValidationError';
  }
}
