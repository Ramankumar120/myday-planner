import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  const validConfig = {
    DATABASE_URL:
      'postgresql://planner:local-password@localhost:5432/planner',
    JWT_SECRET: 'test-secret',
    PORT: '3000',
  };

  it('accepts a PostgreSQL connection and valid port', () => {
    expect(validateEnvironment(validConfig)).toEqual(validConfig);
  });

  it('rejects missing secrets and malformed database configuration', () => {
    expect(() => validateEnvironment({ ...validConfig, JWT_SECRET: '' })).toThrow(
      'JWT_SECRET must be configured',
    );
    expect(() =>
      validateEnvironment({ ...validConfig, DATABASE_URL: 'mysql://localhost' }),
    ).toThrow('DATABASE_URL must use PostgreSQL');
    expect(() => validateEnvironment({ ...validConfig, PORT: '70000' })).toThrow(
      'PORT must be a valid TCP port',
    );
  });
});
