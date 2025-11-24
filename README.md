# SMTP Relay Server

A Node.js SMTP relay server that accepts emails from multiple client accounts and forwards them to Elastic Email. The server supports dynamic "from" addresses based on domain mapping while maintaining consistent authentication to Elastic Email.

## Features

- **Multiple Client Accounts**: Support for multiple client accounts with unique credentials
- **Robust Logging**: Comprehensive logging using Winston with separate log files for different log levels
- **Domain-Based From Address**: Dynamic "from" address mapping based on domain validation
- **Elastic Email Integration**: Seamless forwarding to Elastic Email SMTP servers
- **Authentication**: Secure authentication for client accounts
- **Domain Restrictions**: Optional domain restrictions per client account

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Elastic Email account credentials
- Validated domains on Elastic Email platform

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

## Configuration

### Environment Variables

Create a `.env` file (optional) or set environment variables:

```bash
# SMTP Server Configuration
SMTP_PORT=2525
SMTP_HOSTNAME=0.0.0.0
SMTP_SECURE=false

# Elastic Email Configuration
ELASTIC_EMAIL_HOST=smtp.elasticemail.com
ELASTIC_EMAIL_PORT=2525
ELASTIC_EMAIL_SECURE=false
ELASTIC_EMAIL_USER=your-elastic-email-username
ELASTIC_EMAIL_PASSWORD=your-elastic-email-password

# Client Account 1
CLIENT1_USERNAME=client1
CLIENT1_PASSWORD=password1
CLIENT1_DOMAINS=example.com,anotherdomain.com

# Client Account 2
CLIENT2_USERNAME=client2
CLIENT2_PASSWORD=password2
CLIENT2_DOMAINS=

# Logging
LOG_LEVEL=info
NODE_ENV=development
```

### Configuration File

Alternatively, edit `config.js` directly to configure:

1. **Elastic Email Settings**: Update `elasticEmail` object with your credentials
2. **Client Accounts**: Add/modify accounts in the `clientAccounts` array
3. **Domain Mapping**: Configure `domainMapping` to map domains to specific "from" addresses

Example `config.js`:

```javascript
elasticEmail: {
  host: 'smtp.elasticemail.com',
  port: 2525,
  secure: false,
  auth: {
    user: 'your-elastic-email-username',
    pass: 'your-elastic-email-password'
  }
},

clientAccounts: [
  {
    username: 'client1',
    password: 'secure-password-1',
    allowedDomains: ['example.com', 'anotherdomain.com']
  },
  {
    username: 'client2',
    password: 'secure-password-2',
    allowedDomains: [] // Empty array allows all domains
  }
],

domainMapping: {
  'example.com': 'noreply@example.com',
  'anotherdomain.com': 'support@anotherdomain.com'
}
```

## Running the Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

The server will start on the configured port (default: 2525).

## Usage

### Connecting to the SMTP Server

Clients can connect to the SMTP relay server using standard SMTP clients. Example configuration:

- **Host**: Your server IP or hostname
- **Port**: 2525 (or your configured port)
- **Username**: One of the configured client usernames
- **Password**: The corresponding client password
- **Encryption**: None (or TLS/SSL if configured)

### Testing with Telnet

```bash
telnet localhost 2525
EHLO test
AUTH PLAIN <base64-encoded-credentials>
MAIL FROM:<sender@example.com>
RCPT TO:<recipient@example.com>
DATA
Subject: Test Email
This is a test email.
.
QUIT
```

### Testing with Node.js

```javascript
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'localhost',
  port: 2525,
  secure: false,
  auth: {
    user: 'client1',
    pass: 'password1'
  }
});

transporter.sendMail({
  from: 'sender@example.com',
  to: 'recipient@example.com',
  subject: 'Test Email',
  text: 'This is a test email'
});
```

## Logging

Logs are stored in the `logs/` directory:

- `combined.log`: All logs
- `error.log`: Error-level logs only
- `smtp.log`: SMTP-specific logs
- `exceptions.log`: Uncaught exceptions
- `rejections.log`: Unhandled promise rejections

Log levels can be controlled via the `LOG_LEVEL` environment variable (default: `info`).

## How It Works

1. **Client Authentication**: Clients authenticate using their username/password
2. **Email Reception**: The server receives emails via SMTP
3. **Domain Validation**: If domain restrictions are configured, the server validates the "from" domain
4. **From Address Mapping**: The server maps the "from" address based on domain mapping configuration
5. **Email Forwarding**: The email is forwarded to Elastic Email with the mapped "from" address
6. **Logging**: All operations are logged for troubleshooting

## Domain Mapping

The domain mapping feature allows you to:
- Use validated domains from Elastic Email
- Override the original "from" address with a domain-specific address
- Maintain consistent authentication to Elastic Email while allowing dynamic "from" addresses

Example:
- Original "from": `user@example.com`
- Domain mapping: `example.com` → `noreply@example.com`
- Final "from" sent to Elastic Email: `noreply@example.com`

## Security Considerations

1. **Use Strong Passwords**: Ensure client account passwords are strong
2. **Enable TLS**: Configure TLS/SSL for production use
3. **Domain Restrictions**: Use `allowedDomains` to restrict which domains each client can send from
4. **Firewall**: Restrict access to the SMTP port
5. **Environment Variables**: Use environment variables for sensitive credentials instead of hardcoding

## Troubleshooting

### Connection Issues

- Check that the server is running and listening on the correct port
- Verify firewall rules allow connections to the SMTP port
- Check logs in `logs/error.log` for connection errors

### Authentication Failures

- Verify client credentials in `config.js`
- Check `logs/smtp.log` for authentication attempts
- Ensure AUTH PLAIN or AUTH LOGIN is being used

### Email Forwarding Issues

- Verify Elastic Email credentials are correct
- Check Elastic Email connection in logs
- Ensure domains are validated on Elastic Email platform
- Check `logs/error.log` for forwarding errors

### Domain Mapping Not Working

- Verify domain mapping configuration in `config.js`
- Check that the domain is in the `domainMapping` object
- Review logs to see which "from" address is being used

## License

ISC

