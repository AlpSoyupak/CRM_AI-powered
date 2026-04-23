export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'changeme',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
    from: process.env.EMAIL_FROM || 'noreply@company.com',
  },
  reportRecipients: (process.env.REPORT_RECIPIENTS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean),
};
