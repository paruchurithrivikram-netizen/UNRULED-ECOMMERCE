import { createHmac } from 'crypto';
import { PaymentsService } from './payments.service';

describe('PaymentsService (Razorpay Verification)', () => {
  const mockPrisma: any = {};
  const mockQueue: any = {};
  const mockAudit: any = {};
  let service: PaymentsService;

  beforeEach(() => {
    service = new PaymentsService(mockPrisma, mockQueue, mockAudit);
  });

  it('verifies a valid Razorpay checkout HMAC-SHA256 signature', () => {
    const secret = 'rzp_test_secret_123456';
    const orderId = 'order_UNR_001';
    const paymentId = 'pay_UNR_001';
    const signature = createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(
      service.verifyCheckoutSignature(orderId, paymentId, signature, secret),
    ).toBe(true);
  });

  it('rejects a tampered Razorpay checkout signature', () => {
    const secret = 'rzp_test_secret_123456';
    const orderId = 'order_UNR_001';
    const paymentId = 'pay_UNR_001';
    const badSignature = createHmac('sha256', 'wrong_secret')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(
      service.verifyCheckoutSignature(orderId, paymentId, badSignature, secret),
    ).toBe(false);
  });

  it('verifies a valid Razorpay raw-body webhook signature', () => {
    const webhookSecret = 'whsec_unruled_test_999';
    const rawBody = Buffer.from(
      JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1' } } } }),
      'utf8',
    );
    const sig = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    expect(service.verifyWebhookSignature(rawBody, sig, webhookSecret)).toBe(true);
    expect(
      service.verifyWebhookSignature(Buffer.from('tampered'), sig, webhookSecret),
    ).toBe(false);
  });
});
