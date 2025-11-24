// Load environment variables from .env file
require('dotenv').config();

const SMTPServer = require('smtp-server').SMTPServer;
const nodemailer = require('nodemailer');
const { simpleParser } = require('mailparser');
const config = require('./config');
const logger = require('./logger');

// Create Elastic Email transporter
const elasticEmailTransporter = nodemailer.createTransport({
  host: config.elasticEmail.host,
  port: config.elasticEmail.port,
  secure: config.elasticEmail.secure,
  auth: {
    user: config.elasticEmail.auth.user,
    pass: config.elasticEmail.auth.pass
  },
  // Connection pool options
  pool: true,
  maxConnections: 5,
  maxMessages: 100
});

// Verify Elastic Email connection on startup
elasticEmailTransporter.verify((error, success) => {
  if (error) {
    logger.error('Elastic Email connection failed:', error);
  } else {
    logger.info('Elastic Email connection verified successfully');
  }
});

// Helper function to authenticate clients
function authenticateClient(username, password) {
  const account = config.clientAccounts.find(
    acc => acc.username === username && acc.password === password
  );
  
  if (account) {
    logger.info('Client authenticated successfully', { username });
    return account;
  }
  
  logger.warn('Authentication failed', { username });
  return null;
}

// Helper function to extract domain from email address
function extractDomain(email) {
  if (!email || typeof email !== 'string') return null;
  const match = email.match(/@(.+)$/);
  return match ? match[1].toLowerCase() : null;
}

// Helper function to get "from" address based on domain mapping
function getFromAddress(originalFrom, domain) {
  // Check if domain has a specific mapping
  if (domain && config.domainMapping[domain]) {
    return config.domainMapping[domain];
  }
  // Return original "from" address
  return originalFrom;
}

// Helper function to check if client is allowed to send from domain
function isDomainAllowed(clientAccount, domain) {
  if (!domain) return true;
  
  // If no domain restrictions, allow all
  if (!clientAccount.allowedDomains || clientAccount.allowedDomains.length === 0) {
    return true;
  }
  
  // Check if domain is in allowed list
  return clientAccount.allowedDomains.some(
    allowedDomain => domain.toLowerCase() === allowedDomain.toLowerCase()
  );
}

// Create SMTP server
const server = new SMTPServer({
  name: 'SMTP Relay Server',
  banner: 'SMTP Relay Server Ready',
  
  // Authentication handler
  onAuth(auth, session, callback) {
    const { username, password } = auth;
    
    logger.info('Authentication attempt', { 
      username, 
      method: auth.method,
      remoteAddress: session.remoteAddress 
    });
    
    const account = authenticateClient(username, password);
    
    if (account) {
      // Store account info in session for later use
      session.userAccount = account;
      callback(null, { user: username });
    } else {
      logger.warn('Authentication rejected', { 
        username, 
        remoteAddress: session.remoteAddress 
      });
      callback(new Error('Invalid username or password'));
    }
  },

  // Handle mail from (sender)
  onMailFrom(address, session, callback) {
    const domain = extractDomain(address.address);
    
    logger.info('MAIL FROM received', {
      address: address.address,
      domain,
      username: session.user?.user,
      remoteAddress: session.remoteAddress
    });
    
    // Check if client is authenticated
    if (!session.userAccount) {
      logger.error('MAIL FROM called without authentication');
      return callback(new Error('Authentication required'));
    }
    
    // Check domain restrictions if configured
    if (domain && !isDomainAllowed(session.userAccount, domain)) {
      logger.warn('Domain not allowed for client', {
        domain,
        username: session.user?.user,
        allowedDomains: session.userAccount.allowedDomains
      });
      return callback(new Error(`Domain ${domain} is not allowed for this account`));
    }
    
    callback();
  },

  // Handle RCPT TO (recipient)
  onRcptTo(address, session, callback) {
    logger.info('RCPT TO received', {
      address: address.address,
      username: session.user?.user,
      remoteAddress: session.remoteAddress
    });
    
    // Check if client is authenticated
    if (!session.userAccount) {
      logger.error('RCPT TO called without authentication');
      return callback(new Error('Authentication required'));
    }
    
    // Accept all recipients (you can add validation here if needed)
    callback();
  },

  // Handle email data
  onData(stream, session, callback) {
    const chunks = [];
    let emailSize = 0;
    const maxSize = 10 * 1024 * 1024; // 10MB limit
    
    logger.info('Email data stream started', {
      username: session.user?.user,
      remoteAddress: session.remoteAddress,
      from: session.envelope.mailFrom?.address,
      to: session.envelope.rcptTo.map(rcpt => rcpt.address)
    });
    
    // Collect email data
    stream.on('data', (chunk) => {
      chunks.push(chunk);
      emailSize += chunk.length;
      
      if (emailSize > maxSize) {
        logger.error('Email size exceeds limit', {
          size: emailSize,
          maxSize,
          username: session.user?.user
        });
        stream.destroy();
        callback(new Error('Email size exceeds maximum allowed size'));
      }
    });
    
    stream.on('end', () => {
      const emailBuffer = Buffer.concat(chunks);
      const emailString = emailBuffer.toString();
      
      logger.info('Email data received', {
        size: emailSize,
        username: session.user?.user,
        from: session.envelope.mailFrom?.address,
        to: session.envelope.rcptTo.map(rcpt => rcpt.address)
      });
      
      // Process and forward email
      processEmail(emailString, session)
        .then(() => {
          logger.info('Email forwarded successfully', {
            username: session.user?.user,
            from: session.envelope.mailFrom?.address,
            to: session.envelope.rcptTo.map(rcpt => rcpt.address)
          });
          callback();
        })
        .catch((error) => {
          logger.error('Failed to forward email', {
            error: error.message,
            stack: error.stack,
            username: session.user?.user,
            from: session.envelope.mailFrom?.address,
            to: session.envelope.rcptTo.map(rcpt => rcpt.address)
          });
          callback(error);
        });
    });
    
    stream.on('error', (error) => {
      logger.error('Stream error', {
        error: error.message,
        username: session.user?.user
      });
      callback(error);
    });
  },

  // Connection handler
  onConnect(session, callback) {
    logger.info('New SMTP connection', {
      remoteAddress: session.remoteAddress,
      remotePort: session.remotePort
    });
    callback();
  },

  // Disconnect handler
  onClose(session) {
    logger.info('SMTP connection closed', {
      remoteAddress: session.remoteAddress,
      username: session.user?.user
    });
  },

  // Error handler
  onError(err) {
    logger.error('SMTP server error', {
      error: err.message,
      stack: err.stack
    });
  },

  // Enable AUTH for client authentication
  authMethods: ['PLAIN', 'LOGIN'],
  hidePIPELINING: false,
  hideSTARTTLS: false
});

// Function to process and forward email
async function processEmail(emailString, session) {
  try {
    const fromAddress = session.envelope.mailFrom?.address;
    const toAddresses = session.envelope.rcptTo.map(rcpt => rcpt.address);
    const domain = extractDomain(fromAddress);
    
    // Get the appropriate "from" address based on domain mapping
    const finalFromAddress = getFromAddress(fromAddress, domain);
    
    logger.info('Processing email for forwarding', {
      originalFrom: fromAddress,
      finalFrom: finalFromAddress,
      domain,
      to: toAddresses,
      username: session.user?.user
    });
    
    // Parse the raw email
    const parsed = await simpleParser(emailString);
    
    // Prepare mail options for Elastic Email
    const mailOptions = {
      from: finalFromAddress || parsed.from?.text || parsed.from?.value[0]?.address,
      to: toAddresses,
      subject: parsed.subject || '',
      text: parsed.text || parsed.textAsHtml || '',
      html: parsed.html || parsed.textAsHtml || parsed.text || '',
      // Forward attachments if any
      attachments: parsed.attachments && parsed.attachments.length > 0
        ? parsed.attachments.map(att => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
            cid: att.cid
          }))
        : [],
      // Preserve headers
      headers: parsed.headers.get ? Object.fromEntries(parsed.headers) : parsed.headers,
      // Override the From header
      replyTo: parsed.replyTo?.text || parsed.replyTo?.value?.[0]?.address
    };
    
    // Update the From header in the headers object
    if (mailOptions.headers) {
      mailOptions.headers['From'] = finalFromAddress || mailOptions.from;
    }
    
    const info = await elasticEmailTransporter.sendMail(mailOptions);
    
    logger.info('Email forwarded to Elastic Email', {
      messageId: info.messageId,
      response: info.response,
      from: finalFromAddress,
      to: toAddresses,
      username: session.user?.user
    });
    
    return info;
  } catch (error) {
    logger.error('Error processing email', {
      error: error.message,
      stack: error.stack,
      username: session.user?.user
    });
    throw error;
  }
}

// Start server
const PORT = config.server.port;
const HOSTNAME = config.server.hostname;

server.listen(PORT, HOSTNAME, () => {
  logger.info(`SMTP Relay Server started`, {
    port: PORT,
    hostname: HOSTNAME,
    elasticEmailHost: config.elasticEmail.host,
    elasticEmailPort: config.elasticEmail.port,
    clientAccountsCount: config.clientAccounts.length
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('SMTP server closed');
    elasticEmailTransporter.close();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('SMTP server closed');
    elasticEmailTransporter.close();
    process.exit(0);
  });
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', {
    error: error.message,
    stack: error.stack
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', {
    reason,
    promise
  });
  process.exit(1);
});

