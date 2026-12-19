function databaseTarget(uri) {
  try {
    const parsed = new URL(uri);
    return `${parsed.host.toLowerCase()}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

export function isSafeTestDatabase(databaseName, testUri, developmentUri) {
  const testTarget = databaseTarget(testUri);
  const developmentTarget = databaseTarget(developmentUri);

  return (
    databaseName === 'incidenthub_test' &&
    testTarget !== null &&
    developmentTarget !== null &&
    testUri !== developmentUri &&
    testTarget !== developmentTarget
  );
}
