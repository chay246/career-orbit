import RazorpayCheckout from "./RazorpayCheckout";

/**
 * Legacy checkout modal. All payments now go through the real Razorpay flow
 * with server-side signature verification.
 */
export default function PaymentModal({ course, onClose, onSuccess }) {
  return (
    <RazorpayCheckout
      course={course}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
