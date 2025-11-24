/**
 * Configuration file for SMTP Relay Server
 * 
 * ELASTIC_EMAIL: Configuration for forwarding emails to Elastic Email
 * CLIENT_ACCOUNTS: Multiple client accounts that can authenticate to this relay
 * DOMAIN_MAPPING: Maps domains to specific "from" addresses (optional)
 */

module.exports = {
  // SMTP Server Configuration
  server: {
    port: process.env.SMTP_PORT || 2525,
    hostname: process.env.SMTP_HOSTNAME || '0.0.0.0',
    // Set to true if you want to use TLS
    secure: process.env.SMTP_SECURE === 'true',
    // TLS options (if secure is true)
    tls: {
      // Path to certificate files (if using TLS)
      // cert: '/path/to/cert.pem',
      // key: '/path/to/key.pem'
    }
  },

  // Elastic Email SMTP Configuration
  elasticEmail: {
    host: process.env.ELASTIC_EMAIL_HOST || 'smtp.elasticemail.com',
    port: parseInt(process.env.ELASTIC_EMAIL_PORT || '2525'),
    secure: process.env.ELASTIC_EMAIL_SECURE === 'true', // false for 2525, true for 465
    auth: {
      user: process.env.ELASTIC_EMAIL_USER || 'your-elastic-email-username',
      pass: process.env.ELASTIC_EMAIL_PASSWORD || 'your-elastic-email-password'
    }
  },

  // Client Accounts - Multiple accounts can authenticate
  // Each account has a unique username/password
  clientAccounts: [
    {
      username: process.env.CLIENT1_USERNAME || 'client1',
      password: process.env.CLIENT1_PASSWORD || 'password1',
      // Optional: restrict which domains this client can send from
      allowedDomains: process.env.CLIENT1_DOMAINS ? process.env.CLIENT1_DOMAINS.split(',') : []
    },
    {
      username: process.env.CLIENT2_USERNAME || 'client2',
      password: process.env.CLIENT2_PASSWORD || 'password2',
      allowedDomains: process.env.CLIENT2_DOMAINS ? process.env.CLIENT2_DOMAINS.split(',') : []
    }
    // Add more client accounts as needed
  ],

  // Domain to "From" Address Mapping (optional)
  // If a domain is mapped here, it will override the original "from" address
  // This allows you to use validated domains from Elastic Email
  domainMapping: {
    // Example: 'example.com' -> 'noreply@example.com'
    // Uncomment and modify as needed
    // 'example.com': 'noreply@example.com',
    // 'anotherdomain.com': 'support@anotherdomain.com'
  }
};

