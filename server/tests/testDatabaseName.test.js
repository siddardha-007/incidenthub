import { describe, expect, it } from 'vitest';
import { isSafeTestDatabase } from './testDatabaseName.js';

describe('test database cleanup guard', () => {
  it('allows cleanup only for incidenthub_test with a separate test URI', () => {
    expect(isSafeTestDatabase('incidenthub_test', 'mongodb://test-db/incidenthub_test', 'mongodb://dev-db/incidenthub')).toBe(true);
  });

  it.each(['incidenthub', 'incidenthub-testing', 'my-incidenthub_test', 'IncidentHub_test'])(
    'refuses cleanup for database name %s',
    (databaseName) => {
      expect(isSafeTestDatabase(databaseName, 'mongodb://test-db/incidenthub_test', 'mongodb://dev-db/incidenthub')).toBe(false);
    }
  );

  it('refuses cleanup when the test URI is the development URI', () => {
    const developmentUri = 'mongodb://localhost:27017/incidenthub_test';
    expect(isSafeTestDatabase('incidenthub_test', developmentUri, developmentUri)).toBe(false);
  });

  it('refuses cleanup when credentials differ but both URIs target the same database', () => {
    expect(
      isSafeTestDatabase(
        'incidenthub_test',
        'mongodb://test-user@localhost:27017/incidenthub_test',
        'mongodb://dev-user@localhost:27017/incidenthub_test'
      )
    ).toBe(false);
  });
});
