# Deployment Checklist

## Pre-Deployment Requirements

### 1. Environment Configuration
- [ ] Create `.env` file on the server with actual credentials:
  - `ELASTIC_EMAIL_USER` - Your Elastic Email username
  - `ELASTIC_EMAIL_PASSWORD` - Your Elastic Email password
  - `CLIENT1_USERNAME` - First client username
  - `CLIENT1_PASSWORD` - First client password
  - `CLIENT1_DOMAINS` - Comma-separated list of allowed domains (optional)
  - Add more client accounts as needed (CLIENT2_USERNAME, CLIENT2_PASSWORD, etc.)
  - `SMTP_PORT` - Port for SMTP server (default: 2525)
  - `SMTP_HOSTNAME` - Hostname to bind to (default: 0.0.0.0)

### 2. Domain Mapping Configuration
- [ ] Update `config.js` with your domain mappings in the `domainMapping` object
- [ ] Ensure all domains are validated on Elastic Email platform

### 3. Firewall Configuration
- [ ] Open the SMTP port (default: 2525) in your server firewall
- [ ] Configure Cloudways firewall rules if applicable

### 4. Process Management (Cloudways)
Cloudways typically handles process management, but verify:
- [ ] Application starts with `npm start`
- [ ] Process restarts automatically on failure
- [ ] Logs are accessible for monitoring

## Deployment Steps

1. **Upload Files**
   - Upload all files to Cloudways server
   - Ensure `node_modules` is included (already committed)

2. **Set Environment Variables**
   - Create `.env` file on server with production values
   - **DO NOT** commit `.env` to repository (it's in .gitignore)

3. **Verify Dependencies**
   - Dependencies are already installed in `node_modules`
   - If needed, run `npm install --production` on server

4. **Start Application**
   - Run `npm start` or configure Cloudways to start automatically
   - Check logs in `logs/` directory for startup confirmation

5. **Test Connection**
   - Test SMTP connection on configured port
   - Verify Elastic Email connection is working
   - Send a test email through the relay

## Post-Deployment Verification

- [ ] Server starts without errors
- [ ] Elastic Email connection verified (check logs)
- [ ] SMTP server accepts connections on configured port
- [ ] Client authentication works
- [ ] Emails are forwarded successfully to Elastic Email
- [ ] Logs are being written correctly
- [ ] Domain mapping works as expected

## Monitoring

Monitor these log files:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only
- `logs/smtp.log` - SMTP-specific logs
- `logs/exceptions.log` - Uncaught exceptions
- `logs/rejections.log` - Unhandled promise rejections

## Troubleshooting

If the server doesn't start:
1. Check `.env` file exists and has correct values
2. Verify Elastic Email credentials are correct
3. Check port is not already in use
4. Review `logs/error.log` for specific errors

If emails aren't forwarding:
1. Verify Elastic Email connection in logs
2. Check domain mapping configuration
3. Ensure domains are validated on Elastic Email
4. Review SMTP logs for authentication issues

