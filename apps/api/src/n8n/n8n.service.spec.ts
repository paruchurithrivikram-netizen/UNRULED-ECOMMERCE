import { UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { N8nService } from './n8n.service';

describe('N8nService (Inbound Auth Verification)', () => {
  const service = new N8nService({} as any, {} as any, {} as any);

  it('accepts valid X-N8N-API-KEY', () => {
    process.env.N8N_INBOUND_API_KEY = 'secret-key-unruled';
    expect(() => service.verifyInboundAuth('secret-key-unruled')).not.toThrow();
  });

  it('accepts valid HMAC X-N8N-SIGNATURE', () => {
    process.env.N8N_WEBHOOK_SIGNING_SECRET = 'hmac-secret-unruled';
    const body = Buffer.from(JSON.stringify({ orderNumber: 'UNR-2026-1001' }));
    const sig = createHmac('sha256', 'hmac-secret-unruled').update(body).digest('hex');

    expect(() => service.verifyInboundAuth(undefined, sig, body)).not.toThrow();
  });

  it('rejects invalid credentials', () => {
    process.env.N8N_INBOUND_API_KEY = 'secret-key-unruled';
    expect(() => service.verifyInboundAuth('wrong-key')).toThrow(
      UnauthorizedException,
    );
  });
});
