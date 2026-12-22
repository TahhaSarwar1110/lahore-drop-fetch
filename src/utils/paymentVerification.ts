export type PaymentAmountMismatch = {
  submittedAmount: number;
  enteredAmount: number;
  difference: number;
  direction: "less" | "greater";
};

/** Return the difference requiring manager confirmation, or null when amounts match or no submission exists. */
export const getPaymentAmountMismatch = (
  enteredAmount: number,
  submittedAmount: number | null | undefined,
): PaymentAmountMismatch | null => {
  if (!Number.isFinite(enteredAmount) || !Number.isFinite(submittedAmount) || submittedAmount == null || enteredAmount === submittedAmount) {
    return null;
  }

  return {
    submittedAmount: submittedAmount as number,
    enteredAmount,
    difference: Math.abs(enteredAmount - (submittedAmount as number)),
    direction: enteredAmount < (submittedAmount as number) ? "less" : "greater",
  };
};
