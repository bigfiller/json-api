const { config } = require('./config');

if (config.mode === 'cloud-api') {
  require('./modes/cloudApi').start();
} else {
  require('./modes/webClient').start();
}
