const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim();
};

export const buildApplicationCreatePayload = (formData = {}) => ({
  countryId: Number(formData.countryId ?? 0),
  name: normalizeText(formData.name),
  code: normalizeText(formData.code),
  description: normalizeText(formData.description),
  ownerTeam: normalizeText(formData.ownerTeam),
  documentationUrl: normalizeText(formData.documentationUrl),
});

export const buildEnvironmentCreatePayload = (formData = {}) => ({
  applicationId: Number(formData.applicationId ?? 0),
  name: normalizeText(formData.name).toUpperCase().replace(/-/g, '_'),
  baseUrl: normalizeText(formData.baseUrl),
  enabled: Boolean(formData.enabled),
});

export const buildComponentCreatePayload = (formData = {}) => {
  const payload = {
    environmentId: Number(formData.environmentId ?? 0),
    name: normalizeText(formData.name),
    componentType: formData.componentType || 'APPLICATION_SERVER',
    hostName: normalizeText(formData.hostName),
    port: formData.port === '' || formData.port === null || formData.port === undefined
      ? undefined
      : Number(formData.port),
    technology: normalizeText(formData.technology),
    version: normalizeText(formData.version),
    isCritical: Boolean(formData.isCritical),
  };

  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
};
